import React, { useState } from 'react';
import { UserCheck, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { guardianAPI } from '../utils/api';

interface AcceptInviteProps {
    onInviteAccepted?: () => void;
}

const AcceptGuardianInvite: React.FC<AcceptInviteProps> = ({ onInviteAccepted }) => {
    const [inviteToken, setInviteToken] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleAcceptInvite = async () => {
        if (!inviteToken || inviteToken.trim().length === 0) {
            setError('Please enter an invite token');
            return;
        }

        setIsLoading(true);
        setError('');
        setSuccess('');

        try {
            const result = await guardianAPI.acceptInvite(inviteToken.trim());

            if (result.success) {
                setSuccess('Successfully linked to student account!');
                setInviteToken('');

                // Notify parent component to refresh
                if (onInviteAccepted) {
                    setTimeout(() => {
                        onInviteAccepted();
                    }, 1500);
                }
            } else {
                setError(result.error || 'Failed to accept invite. Please check the token and try again.');
            }
        } catch (err) {
            setError('An error occurred while accepting the invite');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
                <UserCheck size={20} className="text-green-600" />
                <h3 className="font-bold text-gray-900">Link Student Account</h3>
            </div>

            <p className="text-sm text-gray-600 mb-4">
                Enter the invite token your child shared with you to link their account.
            </p>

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

            <div className="space-y-3">
                <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">
                        Invite Token
                    </label>
                    <input
                        type="text"
                        value={inviteToken}
                        onChange={(e) => setInviteToken(e.target.value)}
                        placeholder="Paste the token from your child here"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 font-mono text-sm"
                        disabled={isLoading}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                        The token is a long string of characters your child copied from their dashboard
                    </p>
                </div>

                <button
                    onClick={handleAcceptInvite}
                    disabled={isLoading || !inviteToken}
                    className="w-full bg-green-600 text-white px-4 py-2.5 rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                    {isLoading ? (
                        <>
                            <Loader2 size={16} className="animate-spin" />
                            Accepting Invite...
                        </>
                    ) : (
                        <>
                            <UserCheck size={16} />
                            Accept Invite
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};

export default AcceptGuardianInvite;
