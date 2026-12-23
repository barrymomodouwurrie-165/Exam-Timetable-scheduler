export const SCHOOL_STATUSES = ["pending", "active", "suspended"];

export function getAccessState(school, now = new Date()) {
  if (school.status === "pending" || school.status === "suspended") {
    return school.status;
  }
  if (school.subscriptionEndsAt && new Date(school.subscriptionEndsAt) <= now) {
    return "expired";
  }
  return "active";
}

export function canUseTimetables(accessState, method) {
  if (accessState === "active") return true;
  return accessState === "expired" && (method === "GET" || method === "HEAD");
}

export const ACCESS_MESSAGES = {
  pending:
    "Your school account is awaiting activation. You can use the scheduler once your payment has been confirmed.",
  suspended:
    "Your school account has been suspended. Contact us to restore access.",
  expired:
    "Your subscription has ended. Renew it to keep creating and editing timetables.",
};
