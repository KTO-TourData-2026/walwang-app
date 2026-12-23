import type { UserRelation } from "@/types/profile";

export type FriendRequestBox = "received" | "sent";

export interface FriendUser {
  userId: string;
  nickname: string;
  profileImageUrl: string | null;
}

export interface Friend extends FriendUser {
  stampCount: number;
  friendsSince: string;
}

export interface FriendRequest {
  requestId: string;
  user: FriendUser;
  createdAt: string;
}

export interface FriendCodeUser extends FriendUser {
  relation: UserRelation;
}

// 상대가 먼저 요청한 상태에서 요청하면 바로 ACCEPTED가 온다.
export interface FriendRequestResult {
  requestId: string;
  status: "PENDING" | "ACCEPTED";
}

export interface BlockedUser {
  userId: string;
  nickname: string;
  blockedAt: string;
}
