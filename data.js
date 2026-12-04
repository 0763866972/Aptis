// Dữ liệu đề luyện Aptis Reading - Question 5 (Sắp xếp tiêu đề 1 -> 7)
// Mỗi đề gồm danh sách `headings` theo ĐÚNG THỨ TỰ từ 1 đến 7.
// Mỗi tiêu đề có thể là chuỗi tiếng Anh hoặc object { en: "...", vi: "..." }.

window.APTIS_DATA = {
  readingQ5: [
    {
      id: "q5-mountain",
      title: "Đề 1: Mountain",
      tag: "Reading Q5",
      builtIn: true,
      mnemonic: {
        story: "Đổi góc nhìn (1) → Đạt thành tựu (2) → Khoe thành tựu (3) → Ưu tiên sai (4) → Lộ sự thật đáng lo (5) → Tập trung bền vững (6) → Gắn bó thân mật (7).",
        keywords: "Changing (1) → Achievement (2) → Publicising (3) → Wrong (4) → Disturbing (5) → Sustainability (6) → Intimate (7)",
        groups: [
          {
            label: "Cụm 1–2–3 (Leo & Khoe)",
            detail: "Đổi nhận thức về núi (1: Changing) → thấy leo đỉnh là thành tựu (2: A sense of achievement) → đạt xong liền khoe lên mạng (3: Publicising one's achievements). Mẹo: câu 2 'achievement' (ít) luôn đứng trước câu 3 'Publicising... achievements' (nhiều)."
          },
          {
            label: "Cụm 4–5 (Mặt trái)",
            detail: "Khoe quá thành đặt ưu tiên sai (4: A wrong priority) → để lộ sự thật đáng lo ngại (5: A disturbing revelation). Mẹo: 'sai' (wrong) trước rồi mới 'đáng lo' (disturbing)."
          },
          {
            label: "Cụm 6–7 (Giải pháp & Kết đẹp)",
            detail: "Phải hướng tới bền vững (6: Sustainability) → để tìm lại mối quan hệ gắn bó với thiên nhiên (7: An intimate relationship). Mẹo: kết bài luôn ấm áp = intimate."
          }
        ]
      },
      headings: [
        {
          en: "Our changing perceptions toward mountain",
          vi: "Sự thay đổi trong nhận thức của chúng ta về núi non"
        },
        {
          en: "A sense of achievement",
          vi: "Cảm giác đạt được thành tựu"
        },
        {
          en: "Publicising one's achievements",
          vi: "Công khai / phô trương thành tích cá nhân"
        },
        {
          en: "A wrong priority",
          vi: "Một sự ưu tiên sai lầm"
        },
        {
          en: "A disturbing revelation",
          vi: "Một sự tiết lộ đáng lo ngại"
        },
        {
          en: "A new focus on sustainability",
          vi: "Trọng tâm mới về tính bền vững"
        },
        {
          en: "An intimate relationship",
          vi: "Một mối quan hệ gắn bó mật thiết"
        }
      ]
    }
  ]
};
