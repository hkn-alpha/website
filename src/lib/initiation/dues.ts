export type DuesStatus = "paid" | "due" | "overdue";

/** `deadline` is a day such as "2027-02-05", and dues can be paid until that day ends */
export function duesStatus(paid: boolean, deadline: string | null, now: number): DuesStatus {
  if (paid) return "paid";
  if (deadline && new Date(`${deadline}T23:59:59`).getTime() < now) return "overdue";
  return "due";
}

/** For example "Friday, February 5" */
export const formatDay = (day: string) =>
  new Date(`${day}T12:00`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
