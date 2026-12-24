import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .min(1, "이메일을 입력해주세요.")
  .pipe(z.email("이메일 형식이 올바르지 않아요."));

export const passwordSchema = z
  .string()
  .min(8, "비밀번호는 8~64자로 입력해주세요.")
  .max(64, "비밀번호는 8~64자로 입력해주세요.");

export const nicknameSchema = z
  .string()
  .trim()
  .min(2, "닉네임은 2~10자로 입력해주세요.")
  .max(10, "닉네임은 2~10자로 입력해주세요.");
