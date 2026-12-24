import { apiClient, idempotencyHeader } from "@/api/client";
import { API_ENDPOINTS } from "@/api/endpoints";
import type {
  BlockedUser,
  Friend,
  FriendCodeUser,
  FriendRequest,
  FriendRequestBox,
  FriendRequestResult,
  FriendUser,
} from "@/types/friend";
import type { SliceResponse } from "@/types/profile";

const PAGE_SIZE = 20;

function withImage<T extends FriendUser>(user: T): T {
  return { ...user, profileImageUrl: user.profileImageUrl ?? null };
}

export async function getFriendsPage(
  page: number,
): Promise<SliceResponse<Friend>> {
  const { data } = await apiClient.get<SliceResponse<Friend>>(
    API_ENDPOINTS.friend.list,
    { params: { page, size: PAGE_SIZE } },
  );
  return { items: data.items.map(withImage), hasNext: data.hasNext };
}

export async function getFriendRequestsPage(
  box: FriendRequestBox,
  page: number,
): Promise<SliceResponse<FriendRequest>> {
  const { data } = await apiClient.get<SliceResponse<FriendRequest>>(
    API_ENDPOINTS.friend.requests,
    { params: { box, page, size: PAGE_SIZE } },
  );
  return {
    items: data.items.map((item) => ({ ...item, user: withImage(item.user) })),
    hasNext: data.hasNext,
  };
}

// 차단 관계도 없는 코드와 같은 404다. 1시간 30회를 넘으면 429.
export async function findUserByFriendCode(
  friendCode: string,
): Promise<FriendCodeUser> {
  const { data } = await apiClient.get<FriendCodeUser>(
    API_ENDPOINTS.friend.byCode(friendCode),
  );
  return withImage(data);
}

export async function sendFriendRequest(
  targetUserId: string,
  idempotencyKey: string,
): Promise<FriendRequestResult> {
  const { data } = await apiClient.post<FriendRequestResult>(
    API_ENDPOINTS.friend.requests,
    { targetUserId },
    { headers: idempotencyHeader(idempotencyKey) },
  );
  return data;
}

export async function acceptFriendRequest(requestId: string): Promise<void> {
  await apiClient.post(API_ENDPOINTS.friend.accept(requestId));
}

export async function deleteFriendRequest(requestId: string): Promise<void> {
  await apiClient.delete(API_ENDPOINTS.friend.request(requestId));
}

export async function deleteFriend(userId: string): Promise<void> {
  await apiClient.delete(API_ENDPOINTS.friend.detail(userId));
}

export async function blockUser(userId: string): Promise<void> {
  await apiClient.post(API_ENDPOINTS.friend.block(userId));
}

export async function unblockUser(userId: string): Promise<void> {
  await apiClient.delete(API_ENDPOINTS.friend.block(userId));
}

export async function getBlocksPage(
  page: number,
): Promise<SliceResponse<BlockedUser>> {
  const { data } = await apiClient.get<SliceResponse<BlockedUser>>(
    API_ENDPOINTS.friend.blocks,
    { params: { page, size: PAGE_SIZE } },
  );
  return data;
}
