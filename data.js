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
        summary: "Mẹo câu chuyện: Đổi cách nhìn về núi (1) → thấy leo đỉnh là thành tựu (2) → đạt xong đem khoe (3) → khoe quá thành ưu tiên sai (4) → lộ ra sự thật đáng lo (5) → sửa bằng bền vững (6) → mới gắn bó thân mật với thiên nhiên (7).",
        steps: [
          {
            kw: "Changing",
            cue: "Đổi góc nhìn",
            tip: "Mở bài luôn giới thiệu chủ đề ('mountain') và sự thay đổi theo thời gian ('changing')."
          },
          {
            kw: "Achievement",
            cue: "Đạt thành tựu",
            tip: "Phải đạt được trước rồi mới khoe ở câu 3. Nhớ mẹo: câu 2 'achievement' (ít) đứng trước câu 3."
          },
          {
            kw: "Publicising",
            cue: "Khoe thành tựu",
            tip: "Sau khi đạt thành tựu thì 'Publicising' (công khai/khoe). Có 'achievements' (số nhiều) đi sau câu 2."
          },
          {
            kw: "Wrong",
            cue: "Ưu tiên sai",
            tip: "Vì mải khoe ở câu 3 nên sinh ra mặt trái đầu tiên: đặt mục tiêu sai lầm ('wrong priority')."
          },
          {
            kw: "Disturbing",
            cue: "Lộ điều đáng lo",
            tip: "Từ cái 'sai' (4) dẫn đến hậu quả 'đáng lo' (5) khi sự thật được phơi bày ('revelation')."
          },
          {
            kw: "Sustainability",
            cue: "Hướng bền vững",
            tip: "Có vấn đề đáng lo (5) thì đoạn gần cuối luôn đưa giải pháp mới ('A new focus...')."
          },
          {
            kw: "Intimate",
            cue: "Gắn bó mật thiết",
            tip: "Kết bài luôn tích cực, nhẹ nhàng: quay lại mối quan hệ gắn bó với thiên nhiên."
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
