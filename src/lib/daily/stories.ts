// "Đời sống hằng ngày": recurring characters describe their day and talk to each other.
// Lines are [speaker, English, Vietnamese]. Each line has a pre-generated clip
// (scripts/audio/speech-lines.mts); run `npm run speech` after editing any English text.

export type CastId = "emma" | "tom" | "linh" | "minh" | "grace" | "jamal" | "olivia" | "wilson" | "chloe" | "daniel";
export type Cast = { id: CastId; name: string; voice: string; model: string; about: string; color: string };

export const CAST: Record<CastId, Cast> = {
  emma: { id: "emma", name: "Emma", voice: "af_heart", model: "female_adult_01", about: "Pha chế ở Sunrise Coffee, dậy sớm và luôn vui vẻ", color: "#f59e0b" },
  tom: { id: "tom", name: "Tom", voice: "bm_fable", model: "male_adult_16", about: "Người Anh, thích đi dạo và nấu ăn", color: "#10b981" },
  linh: { id: "linh", name: "Linh", voice: "af_aoede", model: "female_adult_05", about: "Du học sinh Việt Nam, mới tới thành phố", color: "#ec4899" },
  minh: { id: "minh", name: "Minh", voice: "am_puck", model: "male_adult_10", about: "Lập trình viên, bạn của Linh", color: "#ef4444" },
  grace: { id: "grace", name: "Grace", voice: "af_bella", model: "female_adult_17", about: "Thu ngân siêu thị, mẹ của hai con nhỏ", color: "#22c55e" },
  jamal: { id: "jamal", name: "Jamal", voice: "am_onyx", model: "delivery_male_01", about: "Giao hàng, hài hước và thoải mái", color: "#f97316" },
  olivia: { id: "olivia", name: "Olivia", voice: "bf_emma", model: "business_female_04", about: "Lễ tân khách sạn, ngăn nắp và đúng giờ", color: "#8b5cf6" },
  wilson: { id: "wilson", name: "Mr. Wilson", voice: "bm_lewis", model: "male_adult_03", about: "Thủ thư 67 tuổi, yêu sách và khu vườn", color: "#92400e" },
  chloe: { id: "chloe", name: "Chloe", voice: "bf_isabella", model: "female_adult_15", about: "Bán quần áo, mê thời trang", color: "#db2777" },
  daniel: { id: "daniel", name: "Daniel", voice: "am_michael", model: "business_male_06", about: "Phục vụ nhà hàng, đang tập chạy bộ", color: "#0ea5e9" },
};

export type StoryLine = [who: CastId, en: string, vi: string];
export type Story = {
  slug: string;
  title: string;
  titleVi: string;
  level: "A1" | "A2" | "B1";
  topic: string;
  icon: string;
  scene: string;
  lines: StoryLine[];
  phrases: { en: string; vi: string; note: string }[];
  quiz: { q: string; options: string[]; answer: number; why: string }[];
};

export const STORIES: Story[] = [
  {
    slug: "buoi-sang-cua-emma", title: "Emma's Morning", titleVi: "Buổi sáng của Emma", level: "A1", topic: "Thói quen buổi sáng", icon: "🌅",
    scene: "5 giờ rưỡi sáng. Emma kể về buổi sáng trước giờ mở quán.",
    lines: [
      ["emma", "I wake up at half past five every day.", "Ngày nào tôi cũng dậy lúc năm rưỡi."],
      ["emma", "I turn off my alarm and stretch for a minute.", "Tôi tắt báo thức và vươn vai một phút."],
      ["emma", "Then I brush my teeth, wash my face and get dressed.", "Rồi tôi đánh răng, rửa mặt và thay đồ."],
      ["emma", "I never skip breakfast. Today I'm having eggs on toast.", "Tôi không bao giờ bỏ bữa sáng. Hôm nay tôi ăn trứng với bánh mì nướng."],
      ["emma", "I leave home at a quarter past six and walk to work.", "Tôi rời nhà lúc sáu giờ mười lăm và đi bộ tới chỗ làm."],
      ["tom", "Morning, Emma! You're up early again.", "Chào buổi sáng, Emma! Bạn lại dậy sớm nhỉ."],
      ["emma", "Morning, Tom! The early bird catches the worm.", "Chào Tom! Trâu chậm uống nước đục mà."],
      ["tom", "I'm still half asleep. I need one of your coffees.", "Mình vẫn còn ngái ngủ. Mình cần một ly cà phê của bạn."],
      ["emma", "Come by at seven. I'll make you a strong one.", "Bảy giờ ghé nhé. Mình pha cho một ly đậm."],
      ["tom", "You're the best. See you soon!", "Bạn là nhất. Hẹn lát gặp!"],
    ],
    phrases: [
      { en: "I wake up at half past five.", vi: "Tôi dậy lúc năm rưỡi.", note: "half past five = 5:30. Thói quen dùng hiện tại đơn." },
      { en: "I never skip breakfast.", vi: "Tôi không bao giờ bỏ bữa sáng.", note: "skip + bữa ăn = bỏ bữa." },
      { en: "I'm still half asleep.", vi: "Tôi vẫn còn ngái ngủ.", note: "half asleep = nửa tỉnh nửa mơ." },
    ],
    quiz: [
      { q: "What time does Emma leave home?", options: ["5:30", "6:15", "7:00"], answer: 1, why: "“I leave home at a quarter past six” = 6:15." },
      { q: "How does Emma get to work?", options: ["On foot", "By bus", "By car"], answer: 0, why: "“walk to work” = đi bộ tới chỗ làm." },
      { q: "What will Emma do for Tom?", options: ["Walk him home", "Make him breakfast", "Make him a strong coffee"], answer: 2, why: "“I'll make you a strong one”: one = a coffee." },
    ],
  },
  {
    slug: "ngay-giat-do", title: "Laundry Day", titleVi: "Ngày giặt đồ", level: "A2", topic: "Việc nhà", icon: "🧺",
    scene: "Linh lần đầu dùng máy giặt chung trong ký túc xá và gặp Minh.",
    lines: [
      ["linh", "It's Sunday, and I've run out of clean clothes.", "Hôm nay Chủ nhật, mà tôi hết sạch quần áo sạch rồi."],
      ["linh", "I'm carrying a huge basket down to the laundry room.", "Tôi đang bê một giỏ đồ to đùng xuống phòng giặt."],
      ["linh", "Excuse me, do you know how this machine works?", "Xin lỗi, bạn biết máy này dùng thế nào không?"],
      ["minh", "Sure. First, separate the white clothes from the dark ones.", "Biết chứ. Đầu tiên, tách đồ trắng khỏi đồ tối màu."],
      ["linh", "Oops. I was about to put everything in together.", "Ôi. Mình suýt bỏ hết vào chung."],
      ["minh", "I did that once. All my shirts turned pink!", "Mình từng làm thế rồi. Tất cả áo sơ mi biến thành màu hồng!"],
      ["linh", "Oh no! How much detergent should I use?", "Ôi không! Mình nên dùng bao nhiêu nước giặt?"],
      ["minh", "Just one cap. Then choose a cold wash and press start.", "Một nắp thôi. Rồi chọn giặt nước lạnh và bấm nút chạy."],
      ["linh", "That's easier than I thought. How long does it take?", "Dễ hơn mình tưởng. Mất bao lâu vậy?"],
      ["minh", "About forty minutes. Want to get a snack while we wait?", "Khoảng bốn mươi phút. Đi ăn nhẹ trong lúc chờ không?"],
      ["linh", "Good idea. It's my treat, for saving my shirts.", "Ý hay đấy. Mình mời, vì bạn đã cứu mấy cái áo của mình."],
    ],
    phrases: [
      { en: "I've run out of clean clothes.", vi: "Tôi hết quần áo sạch rồi.", note: "run out of + danh từ = hết, cạn." },
      { en: "I was about to put everything in.", vi: "Tôi suýt bỏ hết vào.", note: "be about to + V = sắp, suýt làm gì." },
      { en: "It's my treat.", vi: "Để tôi mời.", note: "Dùng khi bạn muốn trả tiền cho người khác." },
    ],
    quiz: [
      { q: "What happened to Minh's shirts once?", options: ["They got lost", "They turned pink", "They shrank"], answer: 1, why: "“All my shirts turned pink!”" },
      { q: "How much detergent should Linh use?", options: ["One cap", "Two caps", "None"], answer: 0, why: "“Just one cap.”" },
      { q: "“It's my treat” means Linh will…", options: ["wash his clothes", "pay for the snack", "wait alone"], answer: 1, why: "treat = khao, mời." },
    ],
  },
  {
    slug: "nau-bua-toi", title: "Cooking Together", titleVi: "Cùng nấu bữa tối", level: "A2", topic: "Nấu ăn", icon: "🍲",
    scene: "Tom mời Linh tới nhà. Linh dạy Tom nấu một món canh Việt Nam.",
    lines: [
      ["tom", "Thanks for coming over. What are we making tonight?", "Cảm ơn bạn đã tới. Tối nay mình nấu gì?"],
      ["linh", "A simple Vietnamese soup. My mom makes it every week.", "Một món canh Việt Nam đơn giản. Mẹ mình tuần nào cũng nấu."],
      ["linh", "Could you chop the onions while I wash the vegetables?", "Bạn thái hành giúp mình trong lúc mình rửa rau nhé?"],
      ["tom", "No problem. Oh, my eyes are watering already.", "Không vấn đề. Ôi, mắt mình chảy nước rồi."],
      ["linh", "Now heat some oil in the pan and add the garlic.", "Giờ làm nóng ít dầu trong chảo rồi cho tỏi vào."],
      ["tom", "It smells incredible. When do we add the water?", "Thơm không tin nổi. Khi nào thì cho nước?"],
      ["linh", "In a minute. Keep stirring, or the garlic will burn.", "Một phút nữa. Cứ đảo liên tục, không tỏi sẽ cháy."],
      ["tom", "Can I taste it? Hmm, it needs a little salt.", "Mình nếm được không? Ừm, cần thêm chút muối."],
      ["linh", "Try fish sauce instead. That's the secret.", "Thử nước mắm thay muối đi. Đó là bí quyết."],
      ["tom", "Wow! Why have I never tried this before?", "Chà! Sao trước giờ mình chưa từng thử nhỉ?"],
      ["linh", "Help yourself. There's plenty for both of us.", "Cứ tự nhiên. Đủ nhiều cho cả hai đứa mà."],
    ],
    phrases: [
      { en: "Thanks for coming over.", vi: "Cảm ơn bạn đã tới nhà.", note: "come over = ghé nhà ai đó." },
      { en: "Keep stirring, or the garlic will burn.", vi: "Đảo liên tục, không tỏi sẽ cháy.", note: "keep + V-ing = cứ tiếp tục làm gì." },
      { en: "Help yourself.", vi: "Cứ tự nhiên nhé.", note: "Mời người khác tự lấy đồ ăn, thức uống." },
    ],
    quiz: [
      { q: "What does Tom chop?", options: ["Garlic", "Onions", "Carrots"], answer: 1, why: "“Could you chop the onions…”" },
      { q: "What is the secret ingredient?", options: ["Fish sauce", "Salt", "Oil"], answer: 0, why: "“Try fish sauce instead. That's the secret.”" },
      { q: "Why must Tom keep stirring?", options: ["The soup is cold", "The garlic could burn", "There is too much salt"], answer: 1, why: "“or the garlic will burn”" },
    ],
  },
  {
    slug: "ngay-mua-di-lam", title: "A Rainy Commute", titleVi: "Đi làm ngày mưa", level: "A2", topic: "Đi lại", icon: "🌧️",
    scene: "Olivia luôn đúng giờ, nhưng hôm nay trời mưa to và xe buýt trễ.",
    lines: [
      ["olivia", "It's pouring outside, and of course I forgot my umbrella.", "Ngoài trời mưa như trút, và dĩ nhiên tôi quên mang ô."],
      ["olivia", "The bus was supposed to come ten minutes ago.", "Đáng lẽ xe buýt phải tới từ mười phút trước."],
      ["daniel", "Is the number twelve bus running late?", "Xe buýt số mười hai bị trễ à?"],
      ["olivia", "I'm afraid so. I've been waiting for twenty minutes.", "Tôi e là vậy. Tôi đợi hai mươi phút rồi."],
      ["daniel", "Here, share my umbrella. You're soaking wet.", "Đây, đứng chung ô với tôi. Cô ướt sũng rồi kìa."],
      ["olivia", "That's so kind of you. I'm never late for work!", "Anh tốt quá. Tôi chưa bao giờ đi làm trễ!"],
      ["daniel", "Why don't we share a taxi? I'm heading to the park.", "Hay mình đi chung taxi nhé? Tôi đang tới phía công viên."],
      ["olivia", "Perfect, my hotel is right across from it.", "Tuyệt, khách sạn của tôi ở ngay đối diện."],
      ["daniel", "Look, there's one now. Taxi!", "Nhìn kìa, có một chiếc. Taxi!"],
      ["olivia", "You saved my day. Let me pay half.", "Anh cứu ngày hôm nay của tôi rồi. Để tôi trả một nửa."],
    ],
    phrases: [
      { en: "It's pouring outside.", vi: "Ngoài trời mưa như trút.", note: "pour = mưa rất to, mạnh hơn rain." },
      { en: "I'm afraid so.", vi: "Tôi e là vậy.", note: "Xác nhận tin không vui một cách lịch sự." },
      { en: "Why don't we share a taxi?", vi: "Hay mình đi chung taxi nhé?", note: "Why don't we + V? = lời đề nghị cùng làm." },
    ],
    quiz: [
      { q: "What did Olivia forget?", options: ["Her phone", "Her umbrella", "Her ticket"], answer: 1, why: "“I forgot my umbrella.”" },
      { q: "How long has Olivia been waiting?", options: ["10 minutes", "12 minutes", "20 minutes"], answer: 2, why: "“I've been waiting for twenty minutes.”" },
      { q: "Where is the hotel?", options: ["Across from the park", "Next to the bus stop", "Behind the station"], answer: 0, why: "“right across from it”: it = the park." },
    ],
  },
  {
    slug: "sau-gio-lam", title: "After Work", titleVi: "Sau giờ làm", level: "A2", topic: "Gia đình", icon: "🏡",
    scene: "Grace kể chuyện một buổi tối bận rộn với hai con, rồi gọi cho Emma.",
    lines: [
      ["grace", "I finish work at five and pick up my kids from school.", "Tôi tan làm lúc năm giờ và đón các con ở trường."],
      ["grace", "My son does his homework while I make dinner.", "Con trai tôi làm bài tập trong lúc tôi nấu bữa tối."],
      ["grace", "My daughter sets the table, but she always forgets the forks.", "Con gái tôi dọn bàn, nhưng lúc nào cũng quên nĩa."],
      ["grace", "After dinner, we wash the dishes together.", "Ăn xong, cả nhà cùng rửa bát."],
      ["emma", "Hi Grace! Am I calling at a bad time?", "Chào Grace! Mình gọi lúc này có bất tiện không?"],
      ["grace", "Not at all. I just put the kids to bed.", "Không hề. Mình vừa cho bọn trẻ đi ngủ."],
      ["emma", "You sound exhausted. Long day?", "Nghe giọng bạn kiệt sức quá. Một ngày dài à?"],
      ["grace", "Very long. But their goodnight hugs make up for it.", "Dài lắm. Nhưng mấy cái ôm chúc ngủ ngon bù lại hết."],
      ["emma", "Let me babysit on Saturday. You deserve a break.", "Để mình trông bọn trẻ hôm thứ Bảy. Bạn xứng đáng được nghỉ."],
      ["grace", "Are you serious? I owe you one!", "Thật không? Mình nợ bạn một lần nhé!"],
    ],
    phrases: [
      { en: "I pick up my kids from school.", vi: "Tôi đón các con ở trường.", note: "pick up = đón; drop off = đưa tới." },
      { en: "Am I calling at a bad time?", vi: "Tôi gọi lúc này có bất tiện không?", note: "Câu mở đầu điện thoại rất lịch sự." },
      { en: "I owe you one!", vi: "Mình nợ bạn một lần!", note: "Cảm ơn và hứa sẽ giúp lại." },
    ],
    quiz: [
      { q: "What does Grace's daughter always forget?", options: ["Her homework", "The forks", "The plates"], answer: 1, why: "“she always forgets the forks”" },
      { q: "Where are the kids when Emma calls?", options: ["In bed", "At school", "At the table"], answer: 0, why: "“I just put the kids to bed.”" },
      { q: "What does Emma offer to do?", options: ["Cook dinner", "Babysit on Saturday", "Drive to school"], answer: 1, why: "“Let me babysit on Saturday.”" },
    ],
  },
  {
    slug: "tap-chay-bo", title: "The First Run", titleVi: "Buổi chạy đầu tiên", level: "A2", topic: "Sức khỏe", icon: "🏃",
    scene: "Daniel quyết tâm tập thể dục và rủ Jamal chạy trong công viên.",
    lines: [
      ["daniel", "I've decided to get in shape this year.", "Tôi quyết định năm nay phải lấy lại vóc dáng."],
      ["daniel", "I bought new running shoes, so now I have no excuse.", "Tôi mua giày chạy mới rồi, nên giờ hết cớ thoái thác."],
      ["jamal", "Ready? Let's do three laps around the park.", "Sẵn sàng chưa? Chạy ba vòng quanh công viên nhé."],
      ["daniel", "Three? Let's start with one and see how it goes.", "Ba á? Bắt đầu một vòng rồi xem sao đã."],
      ["jamal", "Come on, slow and steady. Don't forget to breathe.", "Nào, chậm mà chắc. Đừng quên thở nhé."],
      ["daniel", "Wait! I'm out of breath already.", "Khoan! Tôi hết hơi rồi."],
      ["jamal", "We've only been running for two minutes, man!", "Mình mới chạy có hai phút thôi mà!"],
      ["daniel", "My legs are killing me. Can we walk for a bit?", "Chân tôi đau muốn chết. Đi bộ một chút được không?"],
      ["jamal", "Sure. Walking is better than sitting on the couch.", "Được chứ. Đi bộ còn hơn ngồi trên ghế sofa."],
      ["daniel", "Same time tomorrow? I'm not giving up.", "Mai cùng giờ này nhé? Tôi không bỏ cuộc đâu."],
      ["jamal", "That's the spirit!", "Phải thế chứ!"],
    ],
    phrases: [
      { en: "I've decided to get in shape.", vi: "Tôi quyết định lấy lại vóc dáng.", note: "get in shape = tập để khỏe, thon gọn." },
      { en: "I'm out of breath.", vi: "Tôi hết hơi rồi.", note: "out of breath = thở không ra hơi." },
      { en: "My legs are killing me.", vi: "Chân tôi đau muốn chết.", note: "… is/are killing me = nói quá về cơn đau." },
    ],
    quiz: [
      { q: "How many laps does Jamal suggest?", options: ["One", "Two", "Three"], answer: 2, why: "“Let's do three laps…”" },
      { q: "How long had they been running when Daniel stopped?", options: ["2 minutes", "10 minutes", "20 minutes"], answer: 0, why: "“We've only been running for two minutes”" },
      { q: "What will Daniel do tomorrow?", options: ["Rest", "Run again", "Buy shoes"], answer: 1, why: "“Same time tomorrow? I'm not giving up.”" },
    ],
  },
  {
    slug: "sua-ong-nuoc", title: "The Leaking Tap", titleVi: "Vòi nước bị rò", level: "B1", topic: "Sự cố trong nhà", icon: "🔧",
    scene: "Vòi nước nhà ông Wilson bị rò. Jamal vừa giao hàng tới và giúp một tay.",
    lines: [
      ["wilson", "The kitchen tap has been dripping all night. I couldn't sleep.", "Vòi nước bếp nhỏ giọt suốt đêm. Bác không ngủ được."],
      ["jamal", "Delivery for Mr. Wilson! Are you okay, sir? You look worried.", "Có hàng cho bác Wilson! Bác ổn không ạ? Trông bác lo lắng quá."],
      ["wilson", "There's water all over the kitchen floor.", "Nước chảy khắp sàn bếp rồi."],
      ["jamal", "Let me take a look. First, we should turn off the water.", "Để cháu xem nào. Trước hết mình nên khóa nước lại."],
      ["wilson", "The valve is under the sink, but it's stuck.", "Van ở dưới bồn rửa, nhưng nó bị kẹt rồi."],
      ["jamal", "Got it! It was just a little rusty.", "Được rồi ạ! Nó chỉ hơi rỉ thôi."],
      ["wilson", "Well done! Should I call a plumber now?", "Giỏi lắm! Giờ bác có nên gọi thợ ống nước không?"],
      ["jamal", "Yes, the tap needs to be replaced. It's too old to fix.", "Có ạ, vòi này cần thay. Nó quá cũ để sửa."],
      ["wilson", "I don't know how to thank you. Stay for a cup of tea.", "Bác không biết cảm ơn cháu sao đây. Ở lại uống tách trà nhé."],
      ["jamal", "I'd love to, but I still have ten packages to deliver.", "Cháu muốn lắm, nhưng cháu còn mười gói hàng phải giao."],
      ["wilson", "Then take some biscuits with you. I insist.", "Vậy mang theo ít bánh quy nhé. Cháu phải nhận đấy."],
    ],
    phrases: [
      { en: "Let me take a look.", vi: "Để tôi xem thử.", note: "take a look = xem qua, kiểm tra." },
      { en: "It's too old to fix.", vi: "Nó quá cũ để sửa.", note: "too + tính từ + to V = quá… để làm gì." },
      { en: "I'd love to, but…", vi: "Tôi muốn lắm, nhưng…", note: "Cách từ chối lời mời lịch sự." },
    ],
    quiz: [
      { q: "Where is the valve?", options: ["Under the sink", "Behind the door", "In the garden"], answer: 0, why: "“The valve is under the sink”" },
      { q: "What does the tap need?", options: ["Cleaning", "Replacing", "Painting"], answer: 1, why: "“the tap needs to be replaced”" },
      { q: "Why can't Jamal stay for tea?", options: ["He doesn't like tea", "He has more deliveries", "He is tired"], answer: 1, why: "“I still have ten packages to deliver.”" },
    ],
  },
  {
    slug: "ke-hoach-cuoi-tuan", title: "Weekend Plans", titleVi: "Kế hoạch cuối tuần", level: "A2", topic: "Bạn bè", icon: "🏖️",
    scene: "Chiều thứ Sáu, Chloe và Linh bàn xem cuối tuần làm gì.",
    lines: [
      ["chloe", "Finally, it's Friday! Are you doing anything this weekend?", "Cuối cùng cũng thứ Sáu! Cuối tuần này bạn có làm gì không?"],
      ["linh", "Nothing special. I might stay in and watch a series.", "Không có gì đặc biệt. Có lẽ mình ở nhà xem phim bộ."],
      ["chloe", "Boring! Do you feel like going to the beach?", "Chán thế! Bạn có muốn đi biển không?"],
      ["linh", "I'd love that, but isn't it going to rain?", "Mình thích lắm, nhưng trời không phải sắp mưa sao?"],
      ["chloe", "Only on Saturday. Sunday is going to be sunny.", "Chỉ thứ Bảy thôi. Chủ nhật trời sẽ nắng."],
      ["linh", "Sunday works for me. What time should we meet?", "Chủ nhật được đấy. Mấy giờ mình gặp?"],
      ["chloe", "How about nine, in front of the station?", "Chín giờ, trước nhà ga nhé?"],
      ["linh", "Could we make it ten? I like to sleep in on Sundays.", "Mười giờ được không? Chủ nhật mình thích ngủ nướng."],
      ["chloe", "Deal! Don't forget your sunscreen.", "Chốt! Đừng quên kem chống nắng nhé."],
      ["linh", "I'll bring some fruit, too. I can't wait!", "Mình sẽ mang theo cả trái cây nữa. Háo hức quá!"],
    ],
    phrases: [
      { en: "Do you feel like going to the beach?", vi: "Bạn có muốn đi biển không?", note: "feel like + V-ing = có hứng làm gì." },
      { en: "Sunday works for me.", vi: "Chủ nhật thì tôi được.", note: "… works for me = thời gian đó hợp với tôi." },
      { en: "I like to sleep in on Sundays.", vi: "Chủ nhật tôi thích ngủ nướng.", note: "sleep in = ngủ nướng có chủ ý." },
    ],
    quiz: [
      { q: "What will the weather be like on Sunday?", options: ["Rainy", "Sunny", "Windy"], answer: 1, why: "“Sunday is going to be sunny.”" },
      { q: "What time will they meet?", options: ["Nine", "Ten", "Eleven"], answer: 1, why: "Linh xin đổi sang mười giờ và Chloe đồng ý: “Deal!”" },
      { q: "What will Linh bring?", options: ["Fruit", "Sandwiches", "An umbrella"], answer: 0, why: "“I'll bring some fruit, too.”" },
    ],
  },
  {
    slug: "goi-ve-nha", title: "Missing Home", titleVi: "Nhớ nhà", level: "B1", topic: "Cảm xúc", icon: "📱",
    scene: "Linh vừa gọi video về nhà xong. Minh nhận ra cô ấy đang buồn.",
    lines: [
      ["linh", "I video call my parents every Sunday evening.", "Tối Chủ nhật nào tôi cũng gọi video cho bố mẹ."],
      ["linh", "They always ask the same question: have you eaten yet?", "Bố mẹ luôn hỏi cùng một câu: con ăn cơm chưa?"],
      ["linh", "I smile on the screen, but I cry a little afterwards.", "Trên màn hình tôi cười, nhưng sau đó tôi khóc một chút."],
      ["minh", "Hey, is everything okay? Your eyes are red.", "Này, mọi chuyện ổn chứ? Mắt bạn đỏ kìa."],
      ["linh", "I'm fine. I'm just a bit homesick.", "Mình ổn. Mình chỉ hơi nhớ nhà."],
      ["minh", "I know the feeling. My first month here was really tough.", "Mình hiểu cảm giác đó. Tháng đầu ở đây với mình rất khó khăn."],
      ["linh", "Really? You always look so confident.", "Thật à? Lúc nào trông bạn cũng tự tin mà."],
      ["minh", "It gets easier, I promise. Joining a club helped me a lot.", "Rồi sẽ dễ hơn, mình hứa đấy. Tham gia câu lạc bộ giúp mình rất nhiều."],
      ["linh", "Maybe I should try that. What kind of club?", "Có lẽ mình nên thử. Câu lạc bộ gì vậy?"],
      ["minh", "A cooking club, actually. We're making noodles on Tuesday.", "Thật ra là câu lạc bộ nấu ăn. Thứ Ba bọn mình làm mì."],
      ["linh", "Count me in. Thanks for listening, Minh.", "Cho mình tham gia với. Cảm ơn bạn đã lắng nghe, Minh."],
    ],
    phrases: [
      { en: "I'm just a bit homesick.", vi: "Tôi chỉ hơi nhớ nhà.", note: "homesick = nhớ nhà (tính từ)." },
      { en: "I know the feeling.", vi: "Tôi hiểu cảm giác đó.", note: "Câu đồng cảm ngắn gọn, tự nhiên." },
      { en: "Count me in.", vi: "Cho tôi tham gia với.", note: "Đồng ý tham gia. Ngược lại: count me out." },
    ],
    quiz: [
      { q: "How does Linh feel?", options: ["Angry", "Homesick", "Bored"], answer: 1, why: "“I'm just a bit homesick.”" },
      { q: "What helped Minh?", options: ["Joining a club", "Changing schools", "Calling a doctor"], answer: 0, why: "“Joining a club helped me a lot.”" },
      { q: "When will they make noodles?", options: ["Sunday", "Monday", "Tuesday"], answer: 2, why: "“We're making noodles on Tuesday.”" },
    ],
  },
  {
    slug: "sinh-nhat-bat-ngo", title: "A Surprise Party", titleVi: "Tiệc sinh nhật bất ngờ", level: "B1", topic: "Lễ, tiệc", icon: "🎂",
    scene: "Hôm nay sinh nhật Olivia. Emma và Daniel lén chuẩn bị ở quán cà phê.",
    lines: [
      ["emma", "Hurry up! She'll be here in ten minutes.", "Nhanh lên! Mười phút nữa cô ấy tới rồi."],
      ["daniel", "I've blown up thirty balloons. My face hurts.", "Mình thổi ba mươi quả bóng rồi. Đau cả mặt."],
      ["emma", "Where should we hide the cake?", "Giấu bánh kem ở đâu đây?"],
      ["daniel", "Put it behind the counter. She'll never look there.", "Để sau quầy đi. Cô ấy sẽ không bao giờ nhìn chỗ đó."],
      ["emma", "Quick, turn off the lights! I can hear her footsteps.", "Nhanh, tắt đèn đi! Mình nghe tiếng bước chân cô ấy rồi."],
      ["olivia", "Hello? Emma? Why is it so dark in here?", "Xin chào? Emma? Sao trong này tối thế?"],
      ["emma", "Surprise! Happy birthday, Olivia!", "Bất ngờ chưa! Chúc mừng sinh nhật, Olivia!"],
      ["olivia", "Oh my goodness! I thought everyone had forgotten!", "Trời ơi! Mình cứ tưởng mọi người quên rồi!"],
      ["daniel", "Forget your birthday? No way. Make a wish!", "Quên sinh nhật bạn á? Đời nào. Ước đi!"],
      ["olivia", "I don't need to. It has already come true.", "Không cần đâu. Điều ước đã thành sự thật rồi."],
    ],
    phrases: [
      { en: "I thought everyone had forgotten!", vi: "Tôi cứ tưởng mọi người quên rồi!", note: "thought + quá khứ hoàn thành: việc xảy ra trước lúc nghĩ." },
      { en: "No way!", vi: "Đời nào!", note: "Phủ nhận mạnh, hoặc tỏ ra không tin nổi." },
      { en: "Make a wish!", vi: "Ước đi!", note: "Nói trước khi thổi nến." },
    ],
    quiz: [
      { q: "Where is the cake hidden?", options: ["Under a table", "Behind the counter", "In the fridge"], answer: 1, why: "“Put it behind the counter.”" },
      { q: "Why does the café look dark?", options: ["They turned off the lights", "It is closed", "There is a power cut"], answer: 0, why: "“Quick, turn off the lights!”" },
      { q: "What did Olivia think before the party?", options: ["Emma was ill", "People forgot her birthday", "It was tomorrow"], answer: 1, why: "“I thought everyone had forgotten!”" },
    ],
  },
  {
    slug: "khu-vuon-cua-ong-wilson", title: "Mr. Wilson's Garden", titleVi: "Khu vườn của ông Wilson", level: "B1", topic: "Hàng xóm", icon: "🌷",
    scene: "Ông Wilson kể về cuộc sống tuổi già và người hàng xóm mới Linh.",
    lines: [
      ["wilson", "I used to live in a busy city, but I prefer a quiet life now.", "Bác từng sống ở thành phố đông đúc, nhưng giờ bác thích cuộc sống yên tĩnh."],
      ["wilson", "Every morning, I water my flowers and listen to the radio.", "Sáng nào bác cũng tưới hoa và nghe đài."],
      ["linh", "Your garden is beautiful, Mr. Wilson. What are those yellow ones?", "Vườn của bác đẹp quá, bác Wilson. Mấy bông màu vàng kia là hoa gì ạ?"],
      ["wilson", "Those are sunflowers. My wife planted the first ones years ago.", "Đó là hoa hướng dương. Vợ bác trồng những cây đầu tiên nhiều năm trước."],
      ["linh", "That's lovely. You must miss her.", "Thật đẹp ạ. Chắc bác nhớ bà lắm."],
      ["wilson", "I do. But whenever they bloom, it feels like she's here.", "Nhớ chứ. Nhưng mỗi khi hoa nở, bác thấy như bà vẫn ở đây."],
      ["linh", "Would you like some help with the garden on weekends?", "Cuối tuần bác có muốn cháu phụ làm vườn không ạ?"],
      ["wilson", "That would be wonderful. My back isn't what it used to be.", "Thế thì tuyệt quá. Lưng bác không còn khỏe như xưa."],
      ["linh", "And maybe you could help me with my English?", "Và có lẽ bác giúp cháu học tiếng Anh nhé?"],
      ["wilson", "It's a deal. Lesson one starts with a cup of tea.", "Đồng ý. Bài một bắt đầu bằng một tách trà."],
    ],
    phrases: [
      { en: "I used to live in a busy city.", vi: "Tôi từng sống ở thành phố đông đúc.", note: "used to + V = từng, giờ không còn nữa." },
      { en: "You must miss her.", vi: "Chắc bạn nhớ bà ấy lắm.", note: "must + V = suy đoán chắc chắn." },
      { en: "It's a deal.", vi: "Đồng ý, chốt nhé.", note: "Chốt một thỏa thuận." },
    ],
    quiz: [
      { q: "Who planted the first sunflowers?", options: ["Mr. Wilson", "His wife", "Linh"], answer: 1, why: "“My wife planted the first ones years ago.”" },
      { q: "What does Linh offer?", options: ["To cook for him", "To help in the garden", "To buy flowers"], answer: 1, why: "“Would you like some help with the garden…?”" },
      { q: "What does Linh get in return?", options: ["Help with her English", "Money", "Some flowers"], answer: 0, why: "“maybe you could help me with my English?”" },
    ],
  },
  {
    slug: "truoc-khi-ngu", title: "Winding Down", titleVi: "Trước khi ngủ", level: "A1", topic: "Buổi tối", icon: "🌙",
    scene: "Minh kể về buổi tối của mình và cố bỏ thói quen xấu với điện thoại.",
    lines: [
      ["minh", "I get home at seven and take off my shoes.", "Tôi về nhà lúc bảy giờ và cởi giày."],
      ["minh", "I take a hot shower and put on my pajamas.", "Tôi tắm nước nóng rồi mặc đồ ngủ."],
      ["minh", "I want to go to bed early, but I look at my phone.", "Tôi muốn đi ngủ sớm, nhưng lại nhìn điện thoại."],
      ["minh", "Suddenly, it's one in the morning!", "Bỗng nhiên đã một giờ sáng!"],
      ["tom", "You look tired, Minh. Did you sleep well?", "Trông bạn mệt quá, Minh. Bạn ngủ ngon không?"],
      ["minh", "Not really. I stayed up too late again.", "Không hẳn. Mình lại thức khuya quá."],
      ["tom", "Put your phone in another room. It works for me.", "Để điện thoại ở phòng khác đi. Cách đó hiệu quả với mình."],
      ["minh", "But my phone is my alarm clock.", "Nhưng điện thoại là đồng hồ báo thức của mình."],
      ["tom", "Buy a real clock. They only cost five dollars.", "Mua đồng hồ thật đi. Chỉ có năm đô thôi."],
      ["minh", "Good point. Tonight, I'll read a book instead.", "Có lý. Tối nay mình sẽ đọc sách thay vì lướt điện thoại."],
      ["tom", "Sleep tight!", "Ngủ ngon nhé!"],
    ],
    phrases: [
      { en: "I stayed up too late.", vi: "Tôi thức khuya quá.", note: "stay up = thức, chưa đi ngủ." },
      { en: "Good point.", vi: "Có lý đấy.", note: "Công nhận ý kiến của người khác." },
      { en: "Sleep tight!", vi: "Ngủ ngon nhé!", note: "Lời chúc ngủ ngon thân mật." },
    ],
    quiz: [
      { q: "Why does Minh go to bed late?", options: ["He works at night", "He looks at his phone", "He watches TV"], answer: 1, why: "“but I look at my phone”" },
      { q: "What does Tom tell Minh to buy?", options: ["A clock", "A phone", "A book"], answer: 0, why: "“Buy a real clock.”" },
      { q: "What will Minh do tonight?", options: ["Call Tom", "Play games", "Read a book"], answer: 2, why: "“Tonight, I'll read a book instead.”" },
    ],
  },
];

export const story = (slug: string) => STORIES.find((s) => s.slug === slug);
