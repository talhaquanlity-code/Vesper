export function formatPlanLimitError(err) {
  const raw = `${err?.message || ''} ${err?.details || ''} ${err?.hint || ''}`;
  if (raw.includes('TEAM_REQUIRED')) {
    return 'Inviting teammates requires the Team plan ($80). Contact us to upgrade.';
  }
  if (raw.includes('SEAT_LIMIT')) {
    return 'This workspace has reached its seat limit on the current plan. Contact us to upgrade to Team.';
  }
  if (raw.includes('WORKSPACE_LIMIT')) {
    return 'Free Solo accounts include 1 workspace. Contact us to upgrade to Team for unlimited workspaces.';
  }
  if (raw.includes('CONTRACT_LIMIT')) {
    return 'Free Solo accounts include up to 50 active contracts. Contact us to upgrade to Team for unlimited contracts.';
  }
  if (raw.includes('INVITE_EMAIL_MISMATCH')) {
    return 'This invite was sent to a different email address. Sign in with the invited email or create your own workspace.';
  }
  return err?.message || 'Something went wrong. Please try again.';
}

export const CONTACT_EMAIL = 'abdulwahabchughtaipk@gmail.com';
export const CONTACT_MAILTO = `mailto:${CONTACT_EMAIL}?subject=Vesper%20Team%20Plan%20Inquiry`;
