/** Lakshya hackathon + policy helpers (keeps URLs and rules in one place). */

export const HACKATHON_SLUG = '24-hours-hackathon';

const DEFAULT_HACKATHON_EXTERNAL_URL =
    'https://unstop.com/hackathons/tarkshastra-2k26-ldce-ahmedabad-1661815?lb=66S4meel&utm_medium=Share&utm_source=online_coding_challenge&utm_campaign=Aryanpar5342';

export function isHackathonEvent(ev) {
    if (!ev) return false;
    const isHackathon =
        ev.slug?.toLowerCase().includes("hackathon") ||
        ev.title?.toLowerCase().includes("hackathon") ||
        ev.name?.toLowerCase().includes("hackathon");
    return !!isHackathon;
}

/** Official partner registration URL; null if not the hackathon. */
export function hackathonExternalUrl(ev) {
    if (!isHackathonEvent(ev)) return null;
    return ev.externalRegistrationUrl || DEFAULT_HACKATHON_EXTERNAL_URL;
}

/** Checkout / legal acknowledgment: no refunds for this event. */
export function requiresNoRefundAck(ev) {
    if (!ev) return false;
    if (ev.noRefundPolicy === true) return true;
    return isHackathonEvent(ev);
}
