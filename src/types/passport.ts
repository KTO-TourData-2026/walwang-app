import type { ReviewAuthor } from "@/types/review";

export interface CommentResponse {
  commentId: string;
  author: ReviewAuthor;
  content: string;
  createdAt: string;
  mine: boolean;
  /** 댓글 작성자와 도장 주인이면 true. */
  deletable: boolean;
}

export interface PassportComment {
  id: string;
  author: ReviewAuthor;
  content: string;
  createdAt: string;
  mine: boolean;
  deletable: boolean;
}
