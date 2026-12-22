import { z } from "zod";

export const nicknameSchema = z
  .string()
  .trim()
  .min(2, "닉네임은 2~10자로 입력해주세요.")
  .max(10, "닉네임은 2~10자로 입력해주세요.");
