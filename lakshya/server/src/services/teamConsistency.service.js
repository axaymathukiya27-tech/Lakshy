import Team from '../models/Team.js';
import TeamMember from '../models/TeamMember.js';

/**
 * Authoritative confirmed-member count for a team.
 */
export async function getAuthoritativeConfirmedCount(teamId) {
  return TeamMember.countDocuments({ teamId, status: 'confirmed' });
}

/**
 * Reconcile a single team's confirmedMemberCount against TeamMember.
 */
export async function reconcileTeamCount(teamId) {
  const actualCount = await getAuthoritativeConfirmedCount(teamId);
  const team = await Team.findById(teamId).lean();
  if (!team) return null;
  const previousCount = team.confirmedMemberCount ?? 0;
  if (previousCount !== actualCount) {
    await Team.findByIdAndUpdate(teamId, { $set: { confirmedMemberCount: actualCount } });
  }
  return { teamId: String(teamId), previousCount, actualCount, updated: previousCount !== actualCount };
}

/**
 * Reconcile all teams' confirmedMemberCount (supports dryRun).
 */
export async function reconcileAllTeams({ dryRun = true } = {}) {
  const teams = await Team.find({}).select('_id confirmedMemberCount').lean();
  let mismatched = 0;
  let updated = 0;
  const details = [];

  for (const team of teams) {
    const actualCount = await getAuthoritativeConfirmedCount(team._id);
    const previousCount = team.confirmedMemberCount ?? 0;
    if (previousCount !== actualCount) {
      mismatched += 1;
      if (!dryRun) {
        await Team.findByIdAndUpdate(team._id, { $set: { confirmedMemberCount: actualCount } });
        updated += 1;
      }
      details.push({ teamId: String(team._id), previousCount, actualCount });
    }
  }

  return { scanned: teams.length, mismatched, updated, dryRun, details };
}

/**
 * Recover an interrupted team-invite operation:
 * 1. Reclaim expired inviteLock (incrementing inviteFence to fence stale writers).
 * 2. Reconcile confirmedMemberCount against authoritative TeamMember records.
 */
export async function recoverInterruptedTeamInvite(teamId) {
  const now = new Date();
  const reclaimed = await Team.findOneAndUpdate(
    { _id: teamId, 'inviteLock.expiresAt': { $lte: now } },
    { $inc: { inviteFence: 1 }, $unset: { inviteLock: 1 } },
    { new: true }
  );
  const countResult = await reconcileTeamCount(teamId);
  return {
    reclaimedLock: Boolean(reclaimed),
    ...countResult,
  };
}

