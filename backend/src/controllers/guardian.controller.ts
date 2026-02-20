import { Request, Response } from 'express';
import crypto from 'crypto';
import GuardianInvite from '../models/GuardianInvite';
import GuardianLink from '../models/GuardianLink';
import User from '../models/User';

// ─── Helpers ─────────────────────────────────────────────────────────

const INVITE_TTL_HOURS = 72;

/** URL-safe random token (43 chars). */
const generateToken = (): string =>
  crypto
    .randomBytes(32)
    .toString('base64url');

// ─── 1) POST /api/guardian/invite  (Student only) ───────────────────

export const createInvite = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { parentEmail } = req.body;

    // ── Validate input ────────────────────────────────────────────
    if (!parentEmail || typeof parentEmail !== 'string') {
      res.status(400).json({ success: false, message: 'parentEmail is required' });
      return;
    }

    const normalised = parentEmail.toLowerCase().trim();

    if (normalised === req.user!.email) {
      res.status(400).json({ success: false, message: 'You cannot invite yourself' });
      return;
    }

    // ── Idempotent: return existing valid invite if one exists ────
    const existing = await GuardianInvite.findOne({
      studentId: userId,
      parentEmail: normalised,
      usedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (existing) {
      res.status(200).json({
        success: true,
        message: 'An active invite already exists',
        data: {
          inviteId: existing._id,
          parentEmail: existing.parentEmail,
          token: existing.token,
          expiresAt: existing.expiresAt,
        },
      });
      return;
    }

    // ── Create new invite ────────────────────────────────────────
    const token = generateToken();
    const expiresAt = new Date(Date.now() + INVITE_TTL_HOURS * 60 * 60 * 1000);

    const invite = await GuardianInvite.create({
      studentId: userId,
      parentEmail: normalised,
      token,
      expiresAt,
    });

    res.status(201).json({
      success: true,
      message: 'Guardian invite created',
      data: {
        inviteId: invite._id,
        parentEmail: invite.parentEmail,
        token: invite.token,
        expiresAt: invite.expiresAt,
      },
    });
  } catch (err: any) {
    // Duplicate-key race condition on partial unique index
    if (err.code === 11000) {
      const fallback = await GuardianInvite.findOne({
        studentId: req.user!.id,
        parentEmail: req.body.parentEmail?.toLowerCase().trim(),
        usedAt: null,
      });
      if (fallback) {
        res.status(200).json({
          success: true,
          message: 'An active invite already exists',
          data: {
            inviteId: fallback._id,
            parentEmail: fallback.parentEmail,
            token: fallback.token,
            expiresAt: fallback.expiresAt,
          },
        });
        return;
      }
    }
    console.error('createInvite error:', err);
    res.status(500).json({ success: false, message: 'Failed to create invite' });
  }
};

// ─── 2) POST /api/guardian/accept  (Parent only) ────────────────────

export const acceptInvite = async (req: Request, res: Response): Promise<void> => {
  try {
    const parentId = req.user!.id;
    const { token } = req.body;

    if (!token || typeof token !== 'string') {
      res.status(400).json({ success: false, message: 'token is required' });
      return;
    }

    // ── Find valid, unused, non-expired invite ───────────────────
    const invite = await GuardianInvite.findOne({
      token,
      usedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!invite) {
      res.status(404).json({ success: false, message: 'Invite not found, expired, or already used' });
      return;
    }

    // ── Ensure invite belongs to this parent's email ─────────────
    if (invite.parentEmail !== req.user!.email) {
      res.status(403).json({ success: false, message: 'This invite was sent to a different email address' });
      return;
    }

    // ── Check if an active link already exists (idempotent) ──────
    const existingLink = await GuardianLink.findOne({
      studentId: invite.studentId,
      parentId,
      status: 'active',
    });

    if (existingLink) {
      // Still mark the invite as consumed
      invite.usedAt = new Date();
      await invite.save();

      res.status(200).json({
        success: true,
        message: 'Guardian link already exists',
        data: {
          linkId: existingLink._id,
          studentId: existingLink.studentId,
          parentId: existingLink.parentId,
          status: existingLink.status,
        },
      });
      return;
    }

    // ── Create link + mark invite used (pseudo-transaction) ──────
    const link = await GuardianLink.create({
      studentId: invite.studentId,
      parentId,
      status: 'active',
    });

    invite.usedAt = new Date();
    await invite.save();

    res.status(201).json({
      success: true,
      message: 'Guardian link created',
      data: {
        linkId: link._id,
        studentId: link.studentId,
        parentId: link.parentId,
        status: link.status,
      },
    });
  } catch (err: any) {
    // Duplicate-key race on unique compound { studentId, parentId }
    if (err.code === 11000) {
      // Consume the invite so it can't be replayed
      await GuardianInvite.updateOne(
        { token: req.body.token, usedAt: null },
        { $set: { usedAt: new Date() } },
      );

      const existing = await GuardianLink.findOne({
        parentId: req.user!.id,
        status: 'active',
      });

      if (existing) {
        res.status(200).json({
          success: true,
          message: 'Guardian link already exists',
          data: {
            linkId: existing._id,
            studentId: existing.studentId,
            parentId: existing.parentId,
            status: existing.status,
          },
        });
        return;
      }
    }
    console.error('acceptInvite error:', err);
    res.status(500).json({ success: false, message: 'Failed to accept invite' });
  }
};

// ─── 3) GET /api/guardian/linked-students  (Parent only) ────────────

export const getLinkedStudents = async (req: Request, res: Response): Promise<void> => {
  try {
    const parentId = req.user!.id;

    const links = await GuardianLink.find({ parentId, status: 'active' }).lean();
    const studentIds = links.map((l) => l.studentId);

    if (studentIds.length === 0) {
      res.json({ success: true, data: [] });
      return;
    }

    const students = await User.find(
      { _id: { $in: studentIds }, role: 'student' },
    ).select('fullName email phone status createdAt').lean();

    // Attach linkId for each student
    const result = students.map((s) => {
      const link = links.find((l) => l.studentId.toString() === (s._id as any).toString());
      return {
        linkId: link?._id,
        studentId: s._id,
        fullName: s.fullName,
        email: s.email,
        phone: s.phone ?? null,
        status: s.status,
      };
    });

    res.json({ success: true, data: result });
  } catch (err) {
    console.error('getLinkedStudents error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch linked students' });
  }
};

// ─── 4) GET /api/guardian/my-guardians  (Student only) ──────────────

export const getMyGuardians = async (req: Request, res: Response): Promise<void> => {
  try {
    const studentId = req.user!.id;

    const links = await GuardianLink.find({ studentId, status: 'active' }).lean();
    const parentIds = links.map((l) => l.parentId);

    if (parentIds.length === 0) {
      res.json({ success: true, data: [] });
      return;
    }

    const parents = await User.find(
      { _id: { $in: parentIds }, role: 'parent' },
    ).select('fullName email phone status createdAt').lean();

    const result = parents.map((p) => {
      const link = links.find((l) => l.parentId.toString() === (p._id as any).toString());
      return {
        linkId: link?._id,
        parentId: p._id,
        fullName: p.fullName,
        email: p.email,
        phone: p.phone ?? null,
        status: p.status,
      };
    });

    res.json({ success: true, data: result });
  } catch (err) {
    console.error('getMyGuardians error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch guardians' });
  }
};
