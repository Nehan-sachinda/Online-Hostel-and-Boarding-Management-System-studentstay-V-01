import React, { useState, useEffect } from 'react';
import { UserPlus, Copy, CheckCircle, AlertCircle, Loader2, Trash2, RefreshCw } from 'lucide-react';
import { guardianAPI } from '../utils/api';

interface GuardianInvite {
    _id: string;
    parentEmail: string;
    token: string;
    expiresAt: string;
    createdAt: string;
}

interface LinkedGuardian {
    linkId: string;
    parentId: string;
    fullName: string;
    email: string;
    phone?: string;
    status: string;
}

const GuardianManagement: React.FC = () => {
    const [parentEmail, setParentEmail] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [inviteToken, setInviteToken] = useState('');
    const [pendingInvites, setPendingInvites] = useState<GuardianInvite[]>([]);
    const [linkedGuardians, setLinkedGuardians] = useState<LinkedGuardian[]>([]);
    const [copiedToken, setCopiedToken] = useState('');

    // Check for invite token from registration
    useEffect(() => {
        const storedToken = localStorage.getItem('guardianInviteToken');
        const storedEmail = localStorage.getItem('guardianInviteEmail');

        if (storedToken && storedEmail) {
            setInviteToken(storedToken);
            setSuccess(`Invite created for ${storedEmail} during registration!`);

            // Clear from localStorage after showing
            setTimeout(() => {
                localStorage.removeItem('guardianInviteToken');
                localStorage.removeItem('guardianInviteEmail');
            }, 5000);
        }

        loadGuardians();
    }, []);

    const loadGuardians = async () => {
        try {
            const result = await guardianAPI.getMyGuardians();
            if (result.success && result.data) {
                setLinkedGuardians(result.data);
            }
        } catch (err) {
            console.error('Failed to load guardians:', err);
        }
    };

    const handleSendInvite = async () => {
        if (!parentEmail || !/^\S+@\S+\.\S+$/.test(parentEmail)) {
            setError('Please enter a valid email address');
            return;
        }

        setIsLoading(true);
        setError('');
        setSuccess('');
        setInviteToken('');

        try {
            const result = await guardianAPI.createInvite(parentEmail);

            if (result.success && result.data) {
                setInviteToken(result.data.token);
                setSuccess(`Invite created for ${parentEmail}!`);
                setParentEmail('');

                // Reload to show in pending invites list
                // Note: We'd need a new API endpoint to list pending invites
            } else {
                setError(result.error || 'Failed to create invite');
            }
        } catch (err) {
            setError('An error occurred while creating invite');
        } finally {
            setIsLoading(false);
        }
    };

    const copyToClipboard = (token: string) => {
        navigator.clipboard.writeText(token);
        setCopiedToken(token);
        setTimeout(() => setCopiedToken(''), 2000);
    };

    return (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
                <UserPlus size={20} className="text-primary-600" />
                <h3 className="font-bold text-gray-900">Guardian Access</h3>
            </div>

            {error && (
                <div className="bg-red-50 border border-red-100 rounded-lg p-3 text-red-800 text-sm mb-4 flex items-center gap-2">
                    <AlertCircle size={16} />
                    {error}
                </div>
            )}

            {success && (
                <div className="bg-green-50 border border-green-100 rounded-lg p-3 text-green-800 text-sm mb-4 flex items-center gap-2">
                    <CheckCircle size={16} />
                    {success}
                </div>
            )}

            {/* Invite Token Display */}
            {inviteToken && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                    <p className="text-sm font-semibold text-blue-900 mb-2">Share this token with your parent:</p>
                    <div className="flex items-center gap-2 bg-white p-3 rounded border border-blue-200">
                        <code className="flex-1 text-sm font-mono text-gray-800 break-all">{inviteToken}</code>
                        <button
                            onClick={() => copyToClipboard(inviteToken)}
                            className="bg-blue-600 text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-blue-700 transition-colors flex items-center gap-1"
                        >
                            {copiedToken === inviteToken ? (
                                <>
                                    <CheckCircle size={14} />
                                    Copied!
                                </>
                            ) : (
                                <>
                                    <Copy size={14} />
                                    Copy
                                </>
                            )}
                        </button>
                    </div>
                    <p className="text-xs text-blue-700 mt-2">
                        Token expires in 72 hours. Your parent can accept this invite from their dashboard.
                    </p>
                </div>
            )}

            {/* Create Invite Form */}
            <div className="mb-6">
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Invite Parent/Guardian
                </label>
                <div className="flex gap-2">
                    <input
                        type="email"
                        value={parentEmail}
                        onChange={(e) => setParentEmail(e.target.value)}
                        placeholder="parent@example.com"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                        disabled={isLoading}
                    />
                    <button
                        onClick={handleSendInvite}
                        disabled={isLoading}
                        className="bg-primary-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                        {isLoading ? (
                            <>
                                <Loader2 size={16} className="animate-spin" />
                                Sending...
                            </>
                        ) : (
                            <>
                                <UserPlus size={16} />
                                Send Invite
                            </>
                        )}
                    </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                    Your parent will receive an invite token to link their account.
                </p>
            </div>

            {/* Linked Guardians */}
            <div>
                <div className="flex items-center justify-between mb-3">
                    <p className="text-xs font-semibold text-gray-500 uppercase">
                        Linked Guardians ({linkedGuardians.length})
                    </p>
                    <button
                        onClick={loadGuardians}
                        className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1"
                    >
                        <RefreshCw size={12} />
                        Refresh
                    </button>
                </div>

                {linkedGuardians.length === 0 ? (
                    <div className="text-center py-6 bg-gray-50 rounded-lg border border-gray-100">
                        <p className="text-sm text-gray-500">No guardians linked yet</p>
                        <p className="text-xs text-gray-400 mt-1">Send an invite to get started</p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {linkedGuardians.map((guardian) => (
                            <div
                                key={guardian.linkId}
                                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100"
                            >
                                <div>
                                    <p className="font-medium text-gray-900">{guardian.fullName}</p>
                                    <p className="text-xs text-gray-500">{guardian.email}</p>
                                </div>
                                <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded font-medium">
                                    {guardian.status}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default GuardianManagement;
