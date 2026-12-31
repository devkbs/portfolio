"use server";
import { sendEmail } from "@/lib/nodemailer";
import { z } from "zod";

// 폼 스키마 정의
const schema = z.object({
  username: z
    .string()
    .min(2, { message: "이름은 2자 이상이어야 합니다." })
    .max(50, { message: "이름은 50자 이하여야 합니다." }),
  title: z
    .string()
    .min(2, { message: "제목은 2자 이상이어야 합니다." })
    .max(100, { message: "제목은 100자 이하여야 합니다." }),
  message: z
    .string()
    .min(10, { message: "메시지는 10자 이상이어야 합니다." })
    .max(500, { message: "메시지는 500자 이하여야 합니다." }),
  email: z.email({ message: "올바른 이메일 주소를 입력해주세요." }),
});

export const contactEmail = async (prevState: any, formData: FormData) => {
  await new Promise((resolve) => setTimeout(resolve, 1000)); // 1초 지연 체크

  try {
    const { username, email, message, title } = schema.parse({
      username: formData.get("username"),
      email: formData.get("email"),
      message: formData.get("message"),
      title: formData.get("title"),
    });

    // 첨부 파일은 선택 사항이라 폼에 파일 칸이 없으면 null이 온다
    const file = formData.get("file");
    let dataURI: string | undefined;

    if (file instanceof File && file.size !== 0) {
      if (file.size > 2097152) {
        return {
          isFileSize: false,
          message: "파일 크기는 2MB 이하여야 합니다.",
        };
      } else if (!(
        file.type.match(/image.*/) || file.type.match(/application\/pdf/)
      )) {
        return {
          isFileType: false,
          message: "파일 형식은 image, PDF만 가능합니다.",
        };
      }

      // 파일을 Base64 문자열로 변환
      const buffer = Buffer.from(await file.arrayBuffer());
      const base64String = buffer.toString("base64");

      // Data URI로 포맷팅
      dataURI = `data:${file.type};base64,${base64String}`;
    }

    // console.log(base64String);
    // console.log(dataURI);

    // console.log(username, email, message, title);

    const result = await sendEmail(username, email, message, title, dataURI);
    if (result.status !== 200) {
      return {
        success: false,
        message: "전송에 실패하였습니다. 잠시 후 다시 시도해주세요.",
      };
    }

    return { success: true, message: "문의하기를 성공적으로 전송하였습니다." };
  } catch (error) {
    if (error instanceof z.ZodError) {
      // console.error("유효성 검사 오류:", error.errors);
      return {
        success: false,
        message: "전송에 실패하였습니다.",
        error: error.issues,
      };
    }

    console.error(error);
    return {
      success: false,
      message: "전송에 실패하였습니다. 잠시 후 다시 시도해주세요.",
    };
  }
};
