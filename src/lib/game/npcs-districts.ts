import type { Npc } from "./types";
import { RUDE, c } from "./say.ts";

// People of the outer districts: Old Town, the campus, the airport and the beach.
// Every line is spoken with a pre-generated voice; run `npm run speech` after editing English text.

export const DISTRICT_NPCS: Npc[] = [
  // ─── Old Town ───────────────────────────────────────────────────────────
  {
    id: "joe", name: "Old Joe", sex: "m", role: "Người bán hàng ở chợ", model: "wood_male_01", voice: "am_santa", place: "square",
    persona: "Old Joe, 61, a jolly American farmer who sells fruit and honey at the Old Town Market. He loves a friendly bargain: the fruit basket is five dollars and the honey is seven. He praises his own fruit and tells short stories about his farm.",
    sells: ["fruit", "honey"], goals: ["haggle"],
    script: {
      start: { en: "Fresh fruit, picked this morning! Come and have a look, my friend!", vi: "Trái cây tươi, hái sáng nay! Lại xem đi bạn ơi!", choices: [
        c("How much is a basket of fruit?", "Một giỏ trái cây bao nhiêu tiền ạ?", "price"),
        c("What's in the jar?", "Trong hũ là gì vậy bác?", "honey"),
        c("Can I taste one first?", "Cháu nếm thử một quả trước được không?", "taste"),
      ] },
      taste: { en: "Of course you can! Here, try this one. Sweet, isn't it?", vi: "Được chứ! Đây, thử quả này đi. Ngọt nhỉ?", choices: [
        c("Wow, it's delicious! How much is a basket?", "Ôi, ngon quá! Một giỏ bao nhiêu ạ?", "price"),
        c("It's a bit sour for me. What about the honey?", "Với cháu thì hơi chua. Còn mật ong thì sao ạ?", "honey", { tip: "“What about…?” dùng để chuyển sang hỏi một thứ khác." }),
      ] },
      price: { en: "Seven dollars a basket. Best price in town!", vi: "Bảy đô một giỏ. Giá tốt nhất thành phố!", choices: [
        c("That's a little more than I wanted to pay. Could you do four?", "Hơi cao hơn cháu định trả. Bác bớt còn bốn được không?", "counter", { tip: "“Could you do four?” là cách trả giá lịch sự và rất tự nhiên." }),
        c("Is that your best price?", "Đó là giá tốt nhất của bác rồi ạ?", "best"),
        c("Too expensive. Four dollars.", "Đắt quá. Bốn đô.", "best", { tone: "rude", tip: "Trả giá kiểu ra lệnh dễ làm người bán khó chịu. Thử “Could you do four?” nhé." }),
      ] },
      best: { en: "Hmm. You have a kind face. For you, six dollars.", vi: "Hừm. Trông cháu hiền lành. Với cháu thì sáu đô.", choices: [
        c("How about five, and I'll tell my friends about you?", "Năm đô nhé, rồi cháu sẽ giới thiệu bạn bè tới?", "deal", { tip: "“How about…?” dùng để đưa ra một đề nghị mới." }),
        c("Could you meet me in the middle? Five dollars?", "Mình gặp nhau ở giữa nhé bác? Năm đô?", "deal", { tip: "“Meet me in the middle” = mỗi bên nhường một chút." }),
      ] },
      counter: { en: "Four? You're killing me! Five, and that's my final offer.", vi: "Bốn á? Cháu giết bác mất! Năm đô, giá cuối cùng đấy.", choices: [
        c("Five sounds fair. It's a deal!", "Năm đô là hợp lý. Chốt nhé!", "bought", { fx: [{ buy: "fruit" }, { goal: "haggle" }] }),
        c("Let me look around first. I may come back.", "Để cháu đi xem quanh đã. Có thể cháu quay lại.", "bye"),
      ] },
      deal: { en: "Ha! You drive a hard bargain. All right, five dollars it is.", vi: "Ha! Cháu trả giá giỏi đấy. Được, năm đô vậy.", choices: [
        c("Great, it's a deal. Here you go.", "Tuyệt, chốt nhé. Tiền đây ạ.", "bought", { fx: [{ buy: "fruit" }, { goal: "haggle" }] }),
      ] },
      honey: { en: "That's honey from my own bees. Seven dollars, and it's worth every cent.", vi: "Mật ong từ đàn ong nhà bác đấy. Bảy đô, đáng từng xu.", choices: [
        c("Could you give me a discount if I buy fruit as well?", "Nếu cháu mua cả trái cây thì bác giảm giá được không?", "bundle"),
        c("I'll take a jar, please.", "Cho cháu một hũ ạ.", "bought2", { fx: [{ buy: "honey" }] }),
      ] },
      bundle: { en: "Smart thinking! The honey stays at seven, but the basket goes down to five.", vi: "Khôn đấy! Mật ong vẫn bảy đô, nhưng giỏ trái cây còn năm.", choices: [
        c("I'll just take the fruit, then. It's a deal!", "Vậy cháu chỉ lấy trái cây thôi. Chốt nhé!", "bought", { fx: [{ buy: "fruit" }, { goal: "haggle" }] }),
        c("Perfect. I'll take both, please.", "Tuyệt. Cháu lấy cả hai ạ.", "bought", { fx: [{ buy: "fruit" }, { buy: "honey" }, { goal: "haggle" }] }),
      ] },
      bought2: { en: "Good choice. Put a spoonful in warm water every morning.", vi: "Chọn đúng rồi. Mỗi sáng pha một thìa với nước ấm nhé.", choices: [
        c("Thanks for the tip! How much is the fruit?", "Cảm ơn bác đã mách! Trái cây bao nhiêu ạ?", "price"),
        c("I will. Have a good day, Joe!", "Vâng ạ. Chúc bác một ngày tốt lành!", "bye"),
      ] },
      bought: { en: "Pleasure doing business with you! Come back on Saturday, the peaches will be in.", vi: "Rất vui được bán cho cháu! Thứ Bảy quay lại nhé, lúc đó có đào.", choices: [
        c("I love peaches. See you on Saturday!", "Cháu thích đào lắm. Hẹn bác thứ Bảy!", "end"),
      ] },
      bye: { en: "No hurry, my friend. I'm here all day!", vi: "Không vội đâu bạn. Bác ở đây cả ngày!" },
    },
  },
  {
    id: "sophie", name: "Sophie", sex: "f", role: "Hướng dẫn viên bảo tàng", model: "female_adult_11", voice: "bf_alice", place: "museum",
    persona: "Sophie, 33, an enthusiastic British guide at the City Museum. Tickets are five dollars. She knows the exhibits: a marble horse, a bronze lion, a model of an old Dutch trading ship, a ship's cannon and a treasure chest found by divers in the bay. Photos are allowed without flash.",
    sells: ["museumpass"], goals: ["museum"],
    script: {
      start: { en: "Hello, and welcome to the City Museum. Is this your first visit?", vi: "Xin chào, chào mừng tới Bảo tàng Thành phố. Đây là lần đầu bạn tới à?", choices: [
        c("Yes, it is. How much is a ticket?", "Vâng. Vé bao nhiêu tiền vậy?", "ticket"),
        c("I've been here before, but I'd love to see it again.", "Mình tới rồi, nhưng rất muốn xem lại.", "ticket", { tip: "“I've been here before”: hiện tại hoàn thành cho trải nghiệm đã có." }),
        c("Do you have a student discount?", "Có giảm giá cho sinh viên không?", "student"),
      ] },
      student: { en: "We do! Everyone pays the student price today. It's five dollars.", vi: "Có chứ! Hôm nay ai cũng được giá sinh viên. Năm đô thôi.", choices: [
        c("Lucky me! One ticket, please.", "May quá! Cho mình một vé.", "tour", { fx: [{ buy: "museumpass" }] }),
      ] },
      ticket: { en: "It's five dollars, and that includes a short tour with me.", vi: "Năm đô, đã gồm một vòng tham quan ngắn cùng mình.", choices: [
        c("That sounds perfect. One ticket, please.", "Nghe tuyệt đấy. Cho mình một vé.", "tour", { fx: [{ buy: "museumpass" }] }),
        c("How long does the tour take?", "Đi một vòng mất bao lâu?", "length"),
      ] },
      length: { en: "About twenty minutes, but you can stay as long as you like.", vi: "Khoảng hai mươi phút, nhưng bạn muốn ở lại bao lâu cũng được.", choices: [
        c("Great. I'll take one ticket.", "Tuyệt. Mình lấy một vé.", "tour", { fx: [{ buy: "museumpass" }] }),
      ] },
      tour: { en: "Lovely. On your left is our famous ship. On your right is a chest that divers found in the bay. Which would you like to see first?", vi: "Tuyệt. Bên trái là con tàu nổi tiếng của bảo tàng. Bên phải là chiếc rương thợ lặn tìm thấy dưới vịnh. Bạn muốn xem gì trước?", choices: [
        c("The ship! How old is it?", "Con tàu! Nó bao nhiêu tuổi rồi?", "ship"),
        c("The chest! Was there any gold inside?", "Chiếc rương! Bên trong có vàng không?", "chest"),
        c("Am I allowed to take photos?", "Mình có được chụp ảnh không?", "photos"),
      ] },
      ship: { en: "The real one was built in sixteen forty-two. It carried spices across the ocean, and the journey took eight months.", vi: "Con tàu thật được đóng năm 1642. Nó chở gia vị băng qua đại dương, mỗi chuyến mất tám tháng.", choices: [
        c("Eight months? I can't imagine that!", "Tám tháng á? Mình không tưởng tượng nổi!", "thanks", { fx: [{ goal: "museum" }] }),
        c("What did the sailors eat?", "Thủy thủ ăn gì vậy?", "food"),
      ] },
      food: { en: "Mostly dry biscuits and salted fish. Not exactly a five-star meal!", vi: "Chủ yếu là bánh quy khô và cá muối. Không hẳn là bữa ăn năm sao!", choices: [
        c("I'm glad I live in this century!", "Mừng là mình sống ở thế kỷ này!", "thanks", { fx: [{ goal: "museum" }] }),
      ] },
      chest: { en: "Sadly, no. It was full of letters. But for us, those letters are worth more than gold.", vi: "Tiếc là không. Trong đó toàn thư từ. Nhưng với bảo tàng, những lá thư ấy quý hơn vàng.", choices: [
        c("That's fascinating. What do the letters say?", "Hấp dẫn quá. Thư viết gì vậy?", "letters"),
        c("That's a beautiful story.", "Câu chuyện đẹp quá.", "thanks", { fx: [{ goal: "museum" }] }),
      ] },
      letters: { en: "They're from sailors to their families. One man writes, I will be home when the apples are ripe.", vi: "Đó là thư thủy thủ gửi về nhà. Một người viết: tôi sẽ về khi táo chín.", choices: [
        c("Wow, that gave me goosebumps.", "Ôi, nghe mà nổi da gà.", "thanks", { fx: [{ goal: "museum" }], tip: "“It gave me goosebumps” = làm tôi nổi da gà vì xúc động." }),
      ] },
      photos: { en: "You are, as long as you don't use the flash. It can damage the paintings.", vi: "Được, miễn là bạn không bật đèn flash. Đèn có thể làm hỏng tranh.", choices: [
        c("No flash, got it. Tell me about the ship, please.", "Không flash, mình hiểu rồi. Kể mình nghe về con tàu nhé.", "ship", { tip: "“As long as” = miễn là." }),
      ] },
      thanks: { en: "I'm so glad you enjoyed it. Feel free to look around, and ask me anything.", vi: "Rất vui vì bạn thích. Cứ thoải mái xem quanh, cần gì cứ hỏi mình.", choices: [
        c("Thank you. You're a wonderful guide!", "Cảm ơn bạn. Bạn hướng dẫn hay lắm!", "end"),
      ] },
    },
  },
  {
    id: "henry", name: "Henry", sex: "m", role: "Nhân viên ngân hàng", model: "business_male_05", voice: "bm_daniel", place: "bank",
    persona: "Henry, 39, a careful and courteous British teller at First City Bank. He helps people open an account: he asks for identification, an address and the type of account, explains there is no monthly fee and that the card arrives in five working days. He never asks for a PIN or a password.",
    goals: ["account"],
    script: {
      start: { en: "Good to see you. What can I help you with today?", vi: "Rất vui được gặp bạn. Hôm nay tôi giúp gì được cho bạn?", choices: [
        c("I'd like to open a bank account, please.", "Tôi muốn mở tài khoản ngân hàng.", "id"),
        c("I need to change some money.", "Tôi cần đổi tiền.", "change"),
        c("Someone called me and asked for my PIN.", "Có người gọi và hỏi mã PIN của tôi.", "scam"),
      ] },
      scam: { en: "Please never share it. A real bank will never ask for your PIN. You did the right thing by coming here.", vi: "Xin đừng bao giờ cho ai biết. Ngân hàng thật không bao giờ hỏi mã PIN. Bạn tới đây là đúng rồi.", choices: [
        c("That's good to know. Could I open an account here?", "Biết vậy tốt quá. Tôi mở tài khoản ở đây được không?", "id"),
      ] },
      change: { en: "The exchange desk is closed today, I'm afraid. But if you have an account, you can do it in our app.", vi: "Rất tiếc hôm nay quầy đổi tiền đóng cửa. Nhưng nếu có tài khoản, bạn đổi được trong ứng dụng.", choices: [
        c("In that case, I'd like to open an account.", "Nếu vậy thì tôi muốn mở tài khoản.", "id", { tip: "“In that case” = nếu vậy thì." }),
      ] },
      id: { en: "Certainly. Do you have some identification with you, such as a passport?", vi: "Vâng. Bạn có mang giấy tờ tùy thân không, ví dụ hộ chiếu?", choices: [
        c("Yes, here's my passport.", "Có, hộ chiếu của tôi đây.", "type"),
        c("I only have my student card. Is that okay?", "Tôi chỉ có thẻ sinh viên. Có được không?", "student"),
      ] },
      student: { en: "I'm afraid we need a passport or an identity card. Could you check your bag again?", vi: "Rất tiếc chúng tôi cần hộ chiếu hoặc căn cước. Bạn xem lại trong túi nhé?", choices: [
        c("Oh, wait. Here it is!", "Ồ, khoan. Đây rồi!", "type"),
      ] },
      type: { en: "Thank you. Would you like a current account for everyday spending, or a savings account?", vi: "Cảm ơn bạn. Bạn muốn tài khoản thanh toán để chi tiêu hằng ngày hay tài khoản tiết kiệm?", choices: [
        c("A current account, please. Is there a monthly fee?", "Tài khoản thanh toán ạ. Có phí hằng tháng không?", "fee", { tip: "Anh–Anh: current account. Anh–Mỹ: checking account." }),
        c("What's the difference between them?", "Hai loại khác nhau thế nào?", "difference"),
      ] },
      difference: { en: "You use a current account every day. A savings account pays you interest, but you can't take money out so often.", vi: "Tài khoản thanh toán để dùng hằng ngày. Tài khoản tiết kiệm có lãi, nhưng bạn không rút tiền thường xuyên được.", choices: [
        c("Then a current account is better for me. Is there a fee?", "Vậy tài khoản thanh toán hợp với tôi hơn. Có phí không?", "fee"),
      ] },
      fee: { en: "No, it's completely free. Could you tell me your address in the city?", vi: "Không, hoàn toàn miễn phí. Cho tôi xin địa chỉ của bạn trong thành phố nhé?", choices: [
        c("I'm staying at the Parkside Hotel for now.", "Hiện tôi đang ở Parkside Hotel.", "card", { tip: "“For now” = tạm thời lúc này." }),
        c("I've just moved here, so I don't have one yet.", "Tôi vừa chuyển tới nên chưa có địa chỉ.", "later"),
      ] },
      later: { en: "That's not a problem. We can use your hotel, and you can change it later in the app.", vi: "Không sao. Ta dùng địa chỉ khách sạn, sau này bạn đổi trong ứng dụng.", choices: [
        c("Great, that makes it easy.", "Tuyệt, vậy thì dễ quá.", "card"),
      ] },
      card: { en: "Excellent. Please sign here. Your card will arrive in five working days.", vi: "Rất tốt. Mời bạn ký vào đây. Thẻ sẽ tới trong năm ngày làm việc.", choices: [
        c("Five working days. Thank you for your help, Henry.", "Năm ngày làm việc. Cảm ơn anh đã giúp, Henry.", "bye", { fx: [{ goal: "account" }] }),
        c("Can I use my phone to pay until then?", "Trong lúc chờ tôi trả bằng điện thoại được không?", "app", { fx: [{ goal: "account" }] }),
      ] },
      app: { en: "Yes, you can. Just download our app and follow the steps.", vi: "Được chứ. Bạn chỉ cần tải ứng dụng và làm theo các bước.", choices: [
        c("Brilliant. Thanks a lot!", "Hay quá. Cảm ơn anh nhiều!", "bye"),
      ] },
      bye: { en: "You're most welcome. Enjoy the rest of your day.", vi: "Không có gì. Chúc bạn phần còn lại của ngày thật vui." },
    },
  },
  {
    id: "nora", name: "Nora", sex: "f", role: "Nhân viên bưu điện", model: "female_adult_04", voice: "af_river", place: "post",
    persona: "Nora, 36, a quick and friendly American clerk at the Old Town Post Office. She weighs parcels, asks what is inside for the customs form, and offers standard delivery (two weeks, eleven dollars) or express, which is sold out today.",
    sells: ["parcel"], goals: ["parcel"],
    script: {
      start: { en: "Hi! Are you sending something or picking something up?", vi: "Chào bạn! Bạn gửi đồ hay nhận đồ?", choices: [
        c("I'd like to send this parcel to Vietnam.", "Tôi muốn gửi bưu kiện này về Việt Nam.", "inside"),
        c("I just need some stamps.", "Tôi chỉ cần mua tem.", "stamps"),
        c("Send this box.", "Gửi cái hộp này.", "inside", { tone: "rude", tip: RUDE }),
      ] },
      stamps: { en: "Sorry, we ran out of stamps this morning. More are coming tomorrow.", vi: "Xin lỗi, sáng nay hết tem rồi. Mai mới có thêm.", choices: [
        c("No problem. I also have a parcel for Vietnam.", "Không sao. Tôi còn một bưu kiện gửi về Việt Nam.", "inside"),
        c("Okay, I'll come back tomorrow.", "Vâng, mai tôi quay lại.", "bye", { tip: "“Run out of” = hết sạch thứ gì đó." }),
      ] },
      inside: { en: "Sure. Let me put it on the scale. What's inside?", vi: "Được. Để tôi cân nhé. Bên trong có gì?", choices: [
        c("Just some clothes and a few souvenirs.", "Chỉ có ít quần áo và vài món quà lưu niệm.", "fragile"),
        c("A birthday present for my mom.", "Quà sinh nhật cho mẹ tôi.", "mom"),
      ] },
      mom: { en: "Aw, that's sweet! I need to write it on the form, though. What is it exactly?", vi: "Ôi, dễ thương quá! Nhưng tôi phải ghi vào tờ khai. Cụ thể là gì vậy?", choices: [
        c("It's a teacup. It's handmade.", "Là một tách trà. Đồ làm thủ công.", "fragile"),
      ] },
      fragile: { en: "Got it. Is there anything fragile in there?", vi: "Hiểu rồi. Trong đó có gì dễ vỡ không?", choices: [
        c("Yes, please be careful. It breaks easily.", "Có, chị nhẹ tay giúp. Nó dễ vỡ lắm.", "sticker"),
        c("No, nothing will break.", "Không, không có gì vỡ được.", "speed"),
      ] },
      sticker: { en: "No worries, I'll put a red sticker on it. Now, how fast do you need it there?", vi: "Yên tâm, tôi sẽ dán nhãn đỏ. Bạn cần gửi nhanh cỡ nào?", choices: [
        c("What are my options?", "Có những lựa chọn nào?", "options"),
        c("As soon as possible, please.", "Càng sớm càng tốt ạ.", "options", { tip: "Hay viết tắt là ASAP." }),
      ] },
      speed: { en: "Perfect. How fast do you need it there?", vi: "Tốt. Bạn cần gửi nhanh cỡ nào?", choices: [
        c("There's no rush. How long does it usually take?", "Không gấp ạ. Thường mất bao lâu?", "options", { tip: "“There's no rush” = không vội đâu." }),
      ] },
      options: { en: "Express is full today, so there's standard. It takes about two weeks and costs eleven dollars.", vi: "Hôm nay gửi nhanh hết chỗ, chỉ còn gửi thường. Khoảng hai tuần, giá mười một đô.", choices: [
        c("Two weeks is fine. Here's the money.", "Hai tuần cũng được. Tiền đây ạ.", "receipt", { fx: [{ buy: "parcel" }, { goal: "parcel" }] }),
        c("Can I track it online?", "Tôi theo dõi trên mạng được không?", "track"),
      ] },
      track: { en: "Absolutely. There's a tracking number on your receipt.", vi: "Tất nhiên. Mã theo dõi có trên biên lai.", choices: [
        c("Great, I'll send it standard, please.", "Tuyệt, cho tôi gửi thường.", "receipt", { fx: [{ buy: "parcel" }, { goal: "parcel" }] }),
      ] },
      receipt: { en: "All done! Keep this receipt until it arrives, okay?", vi: "Xong rồi! Giữ biên lai này tới khi hàng tới nơi nhé?", choices: [
        c("I will. Thanks for your help!", "Vâng ạ. Cảm ơn chị đã giúp!", "bye"),
      ] },
      bye: { en: "Anytime! Take care out there.", vi: "Có gì đâu! Đi cẩn thận nhé." },
    },
  },
  {
    id: "rosie", name: "Rosie", sex: "f", role: "Thợ làm bánh", model: "chef_female_01", voice: "bf_lily", place: "bakery",
    persona: "Rosie, 41, a warm British baker who runs the Golden Crust in Old Town. She sells fresh baguettes (three dollars) and birthday cakes (sixteen dollars, strawberry chocolate or carrot). She writes messages on cakes and asks about allergies.",
    sells: ["cake", "baguette"], goals: ["cake"],
    script: {
      start: { en: "Come in, come in! Everything's still warm. What are you in the mood for?", vi: "Mời vào, mời vào! Mọi thứ còn nóng hổi. Bạn thèm món gì nào?", choices: [
        c("It smells amazing in here! I need a birthday cake.", "Ở đây thơm quá! Em cần một chiếc bánh sinh nhật.", "flavour"),
        c("Just a baguette, please.", "Cho em một ổ bánh mì que thôi.", "baguette", { fx: [{ buy: "baguette" }] }),
        c("What's fresh right now?", "Món nào vừa ra lò vậy chị?", "fresh"),
      ] },
      fresh: { en: "The baguettes came out five minutes ago. Careful, they're hot!", vi: "Bánh mì que vừa ra lò năm phút trước. Cẩn thận, nóng đấy!", choices: [
        c("I'll take one, please.", "Cho em một ổ ạ.", "baguette", { fx: [{ buy: "baguette" }] }),
        c("They look great, but I'm here for a birthday cake.", "Trông ngon quá, nhưng em tới mua bánh sinh nhật.", "flavour"),
      ] },
      baguette: { en: "There you go, love. Anything else?", vi: "Của em đây. Còn gì nữa không?", choices: [
        c("Yes, could I order a birthday cake?", "Có ạ, em đặt bánh sinh nhật được không?", "flavour"),
        c("No, that's all. Thank you!", "Không, vậy thôi ạ. Cảm ơn chị!", "bye"),
      ] },
      flavour: { en: "Ooh, whose birthday is it? I've got strawberry chocolate, or my carrot cake.", vi: "Ồ, sinh nhật ai vậy? Chị có bánh sô-cô-la dâu, hoặc bánh cà rốt.", choices: [
        c("It's for my best friend. Strawberry chocolate, please!", "Cho bạn thân của em. Sô-cô-la dâu ạ!", "allergy"),
        c("Which one do people like best?", "Mọi người thích loại nào nhất?", "popular"),
      ] },
      popular: { en: "The strawberry one disappears first at every party.", vi: "Bữa tiệc nào bánh dâu cũng hết trước.", choices: [
        c("Then I'll go with strawberry.", "Vậy em chọn bánh dâu.", "allergy"),
        c("I'd still like to try the carrot cake.", "Em vẫn muốn thử bánh cà rốt.", "nuts"),
      ] },
      nuts: { en: "Good taste! It does have walnuts in it, though. Is that all right?", vi: "Biết chọn đấy! Nhưng bánh có hạt óc chó. Có sao không?", choices: [
        c("That's fine. Nobody is allergic.", "Không sao ạ. Không ai dị ứng.", "message"),
        c("Oh, my friend is allergic to nuts. Strawberry, then.", "Ồ, bạn em dị ứng hạt. Vậy lấy bánh dâu ạ.", "message", { tip: "Luôn báo dị ứng trước khi đặt món: “allergic to…”" }),
      ] },
      allergy: { en: "Lovely. Does anyone have any allergies I should know about?", vi: "Tuyệt. Có ai dị ứng gì chị cần biết không?", choices: [
        c("No, everyone can eat everything.", "Không ạ, ai cũng ăn được hết.", "message"),
        c("Yes, one of us can't eat nuts.", "Có, một bạn không ăn được hạt.", "nonuts"),
      ] },
      nonuts: { en: "Thanks for telling me. There are no nuts in this one, I promise.", vi: "Cảm ơn em đã báo. Bánh này không có hạt, chị đảm bảo.", choices: [
        c("Perfect, thank you.", "Tuyệt, cảm ơn chị.", "message"),
      ] },
      message: { en: "What would you like me to write on it?", vi: "Em muốn chị viết gì lên bánh?", choices: [
        c("Could you write, Happy Birthday, Anna?", "Chị viết “Happy Birthday, Anna” giúp em nhé?", "pickup"),
        c("Something funny, please. Surprise me!", "Viết gì vui vui ạ. Làm em bất ngờ đi!", "funny", { tip: "“Surprise me!” = bạn cứ chọn, tôi thích bất ngờ." }),
      ] },
      funny: { en: "How about, You're not old, you're a classic?", vi: "“Bạn không già, bạn là hàng kinh điển” nhé?", choices: [
        c("Ha! That's perfect. She'll love it.", "Ha! Chuẩn luôn. Bạn ấy sẽ thích lắm.", "pickup"),
      ] },
      pickup: { en: "Done! That's sixteen dollars. I can have it ready in ten minutes.", vi: "Xong! Mười sáu đô nhé. Mười phút nữa là có bánh.", choices: [
        c("Great, I'll wait here. Here's the money.", "Tuyệt, em đợi ở đây. Tiền đây ạ.", "bye", { fx: [{ buy: "cake" }, { goal: "cake" }] }),
        c("Could you put some candles in the box, too?", "Chị bỏ thêm nến vào hộp được không?", "candles"),
      ] },
      candles: { en: "Of course. The candles are on me.", vi: "Tất nhiên. Nến chị tặng.", choices: [
        c("You're so kind. Here's the money.", "Chị tốt quá. Tiền đây ạ.", "bye", { fx: [{ buy: "cake" }, { goal: "cake" }], tip: "“It's on me” = tôi mời, tôi trả." }),
      ] },
      bye: { en: "Enjoy, and save me a slice next time!", vi: "Ăn ngon nhé, lần sau để dành chị một miếng!" },
    },
  },
  {
    id: "sam", name: "Sam", sex: "m", role: "Nhân viên tiệm điện tử", model: "male_adult_11", voice: "am_michael", place: "phone",
    persona: "Sam, 25, a laid-back American who works at Volt Electronics. He explains things without jargon. SIM card: ten dollars with twenty gigabytes for a month. Phone charger: nine dollars. He can also look at a cracked screen.",
    sells: ["sim", "charger"], goals: ["sim"],
    script: {
      start: { en: "Hey, welcome to Volt. Looking for anything in particular?", vi: "Chào, mừng bạn tới Volt. Bạn tìm món gì cụ thể không?", choices: [
        c("I need a SIM card for my phone.", "Mình cần SIM cho điện thoại.", "plan"),
        c("My phone battery dies really fast.", "Pin điện thoại mình tụt nhanh lắm.", "battery"),
        c("Can you fix a cracked screen?", "Bạn sửa màn hình nứt được không?", "screen"),
      ] },
      screen: { en: "We can, but it takes two days. Can you live without it that long?", vi: "Được, nhưng mất hai ngày. Bạn chịu được không có nó lâu vậy không?", choices: [
        c("Probably not! I'll leave it for now. I need a SIM card, though.", "Chắc là không! Tạm để vậy đã. Nhưng mình cần một chiếc SIM.", "plan", { tip: "“Though” ở cuối câu mang nghĩa “nhưng mà”." }),
      ] },
      battery: { en: "That happens when the phone gets old. Did you bring your charger from home?", vi: "Điện thoại cũ hay bị vậy. Bạn có mang sạc từ nhà theo không?", choices: [
        c("I did, but the plug doesn't fit here.", "Có, nhưng phích cắm không vừa ổ ở đây.", "charger"),
        c("Yes, it's fine. I actually came for a SIM card.", "Có, sạc vẫn ổn. Thật ra mình tới mua SIM.", "plan"),
      ] },
      charger: { en: "Classic. This one works with any phone. It's nine dollars.", vi: "Chuyện thường. Cái này dùng được cho mọi điện thoại. Chín đô.", choices: [
        c("I'll take it. I need a SIM card, too.", "Mình lấy. Mình cần cả SIM nữa.", "plan", { fx: [{ buy: "charger" }] }),
        c("Maybe later. Let's start with a SIM card.", "Để sau đi. Mua SIM trước đã.", "plan"),
      ] },
      plan: { en: "Easy. How do you use your phone? Mostly messages, or a lot of video?", vi: "Dễ thôi. Bạn dùng điện thoại thế nào? Chủ yếu nhắn tin hay xem nhiều video?", choices: [
        c("Mostly maps and messages.", "Chủ yếu bản đồ và nhắn tin.", "offer"),
        c("I watch a lot of videos on the bus.", "Mình xem nhiều video trên xe buýt.", "offer"),
      ] },
      offer: { en: "Then this one's for you. Ten dollars, twenty gigabytes, good for a month.", vi: "Vậy gói này hợp với bạn. Mười đô, hai mươi gigabyte, dùng một tháng.", choices: [
        c("Can I call Vietnam with it?", "Mình gọi về Việt Nam bằng nó được không?", "calls"),
        c("What happens when I run out of data?", "Hết dữ liệu thì sao?", "runout"),
        c("Sounds good. Could you set it up for me?", "Được đấy. Bạn cài giúp mình nhé?", "setup", { fx: [{ buy: "sim" }, { goal: "sim" }] }),
      ] },
      calls: { en: "Not directly, but you can use any app to call home for free.", vi: "Không gọi trực tiếp được, nhưng bạn dùng ứng dụng nào cũng gọi về nhà miễn phí.", choices: [
        c("That works for me. Could you set it up?", "Vậy là ổn. Bạn cài giúp mình nhé?", "setup", { fx: [{ buy: "sim" }, { goal: "sim" }] }),
      ] },
      runout: { en: "It just gets slower. You won't get a surprise bill.", vi: "Mạng chỉ chậm lại thôi. Bạn không bị hóa đơn bất ngờ đâu.", choices: [
        c("No surprises. I like that. I'll take it.", "Không bất ngờ, mình thích vậy. Mình lấy nhé.", "setup", { fx: [{ buy: "sim" }, { goal: "sim" }] }),
      ] },
      setup: { en: "Give me a second. Pop it in, turn it on, and you're connected. See the bars?", vi: "Chờ mình chút. Lắp vào, bật lên, và có mạng rồi. Thấy cột sóng chưa?", choices: [
        c("Yes, it's working! You're a lifesaver.", "Rồi, chạy rồi! Bạn cứu mình rồi.", "bye"),
        c("Hmm, it says no service.", "Hừm, nó báo không có sóng.", "restart"),
      ] },
      restart: { en: "Turn it off and on again. Works every time.", vi: "Tắt rồi bật lại đi. Lần nào cũng hiệu quả.", choices: [
        c("Ha, you were right. It's working now!", "Ha, bạn nói đúng. Giờ chạy rồi!", "bye"),
      ] },
      bye: { en: "Cool. If anything goes wrong, you know where to find me.", vi: "Ổn rồi. Có trục trặc gì thì bạn biết tìm mình ở đâu rồi đấy." },
    },
  },

  // ─── Campus ─────────────────────────────────────────────────────────────
  {
    id: "lee", name: "Ms. Lee", sex: "f", role: "Giáo viên tiếng Anh", model: "business_female_03", voice: "af_nova", place: "school",
    persona: "Ms. Lee, 34, a patient and encouraging American English teacher at Maple School. She finds out a student's level and goals, then suggests the conversation class (Tuesday and Thursday at six) or the pronunciation class (Saturday at nine). The first lesson is free.",
    goals: ["enrol"],
    script: {
      start: { en: "Hello! You must be the new student. Come in, take a seat. How long have you been learning English?", vi: "Xin chào! Chắc em là học viên mới. Vào đi, ngồi xuống nhé. Em học tiếng Anh bao lâu rồi?", choices: [
        c("I've been learning for about five years.", "Em học được khoảng năm năm rồi ạ.", "goal", { tip: "“I've been learning for…”: việc bắt đầu trong quá khứ và vẫn tiếp diễn." }),
        c("Since high school, but I'm still shy about speaking.", "Từ hồi cấp ba, nhưng em vẫn ngại nói.", "shy"),
        c("I learn English five years.", "Em học tiếng Anh năm năm.", "goal", { tone: "ok", tip: "Nên nói “I've been learning English for five years.”" }),
      ] },
      shy: { en: "You're not alone. Most of my students feel that way at first. What would you like to be able to do?", vi: "Không chỉ mình em đâu. Lúc đầu học viên nào cũng vậy. Em muốn làm được điều gì?", choices: [
        c("I'd like to chat with people without translating in my head.", "Em muốn trò chuyện mà không phải dịch trong đầu.", "class"),
        c("I want to do well in job interviews.", "Em muốn phỏng vấn xin việc thật tốt.", "class"),
      ] },
      goal: { en: "Well done. And what's the hardest part for you?", vi: "Giỏi lắm. Phần nào khó nhất với em?", choices: [
        c("Listening. People speak so fast!", "Nghe ạ. Mọi người nói nhanh quá!", "listening"),
        c("Pronunciation. People often ask me to repeat myself.", "Phát âm ạ. Mọi người hay bảo em nói lại.", "pron"),
        c("Speaking. I get nervous.", "Nói ạ. Em hay hồi hộp.", "class"),
      ] },
      listening: { en: "They really do! Here's a trick. Listen to the same short clip three times, not three clips once.", vi: "Đúng là nhanh thật! Mẹo nhỏ nhé: nghe một đoạn ngắn ba lần, thay vì nghe ba đoạn mỗi đoạn một lần.", choices: [
        c("That's a great idea. Which class should I take?", "Ý hay quá ạ. Em nên học lớp nào?", "class"),
      ] },
      pron: { en: "Then try our Saturday class. We work on final sounds, like the ends of hats, had and have.", vi: "Vậy thử lớp thứ Bảy nhé. Lớp luyện âm cuối, như đuôi của hats, had và have.", choices: [
        c("Final sounds are my weak point. What time does it start?", "Âm cuối là điểm yếu của em. Mấy giờ bắt đầu ạ?", "saturday"),
        c("Do you have anything during the week?", "Trong tuần có lớp nào không ạ?", "class"),
      ] },
      saturday: { en: "At nine in the morning. The first lesson is free, so you've got nothing to lose.", vi: "Chín giờ sáng. Buổi đầu miễn phí, em chẳng mất gì cả.", choices: [
        c("Nine on Saturday. I'll be there!", "Chín giờ thứ Bảy. Em sẽ tới!", "welcome", { fx: [{ goal: "enrol" }] }),
      ] },
      class: { en: "I think our conversation class is right for you. It's on Tuesdays and Thursdays at six.", vi: "Cô nghĩ lớp hội thoại hợp với em. Lớp học thứ Ba và thứ Năm lúc sáu giờ.", choices: [
        c("How many students are there in a class?", "Một lớp có bao nhiêu học viên ạ?", "size"),
        c("Six o'clock works for me. Can I join?", "Sáu giờ thì được ạ. Em tham gia được không?", "welcome", { fx: [{ goal: "enrol" }] }),
        c("I work in the evenings. Is there another time?", "Em làm việc buổi tối. Có giờ khác không ạ?", "saturday"),
      ] },
      size: { en: "No more than eight, so everybody gets to talk.", vi: "Không quá tám người, nên ai cũng được nói.", choices: [
        c("That's perfect. I'd like to sign up, please.", "Vậy thì tuyệt. Em muốn đăng ký ạ.", "welcome", { fx: [{ goal: "enrol" }] }),
      ] },
      welcome: { en: "Wonderful! Here's a little homework. Talk to three new people in the city today.", vi: "Tuyệt vời! Cô giao bài tập nhỏ nhé: hôm nay hãy nói chuyện với ba người lạ trong thành phố.", choices: [
        c("Challenge accepted! See you in class.", "Em nhận thử thách! Hẹn gặp cô ở lớp.", "end"),
        c("Three people? I'll do my best.", "Ba người ạ? Em sẽ cố hết sức.", "end"),
      ] },
    },
  },
  {
    id: "tara", name: "Coach Tara", sex: "f", role: "Huấn luyện viên", model: "sports_female_02", voice: "af_alloy", place: "sports",
    persona: "Coach Tara, 30, an upbeat American trainer at the Riverside Sports Club. She asks about goals and injuries, suggests a simple plan (three short sessions a week, warm up first, rest days) and sells a day pass for eight dollars.",
    sells: ["daypass"], goals: ["gym"],
    script: {
      start: { en: "Hey, champ! Is this your first time at the club?", vi: "Chào nhà vô địch! Lần đầu bạn tới câu lạc bộ à?", choices: [
        c("Yes. I want to get in shape.", "Vâng. Mình muốn có vóc dáng khỏe.", "goal", { tip: "“Get in shape” = tập cho khỏe và cân đối." }),
        c("I used to work out, but I stopped last year.", "Trước mình có tập, nhưng năm ngoái thì nghỉ.", "goal", { tip: "“Used to” nói về thói quen trong quá khứ nay không còn." }),
        c("How much does it cost to train here?", "Tập ở đây bao nhiêu tiền?", "cost"),
      ] },
      cost: { en: "A day pass is eight dollars. You can use everything, even the basketball court outside.", vi: "Vé một ngày tám đô. Bạn dùng được mọi thứ, cả sân bóng rổ bên ngoài.", choices: [
        c("That's reasonable. One day pass, please.", "Giá hợp lý. Cho mình một vé ngày.", "goal", { fx: [{ buy: "daypass" }] }),
        c("Could you show me what to do first?", "Bạn chỉ mình nên làm gì trước được không?", "goal"),
      ] },
      goal: { en: "Love it. So what's your main goal? Do you want to lose weight, get stronger, or just feel better?", vi: "Thích đấy. Mục tiêu chính của bạn là gì? Giảm cân, khỏe hơn, hay chỉ cần thấy dễ chịu hơn?", choices: [
        c("I'd like to get stronger.", "Mình muốn khỏe hơn.", "injury"),
        c("I sit all day, and my back hurts.", "Mình ngồi cả ngày nên đau lưng.", "back"),
        c("I just want more energy.", "Mình chỉ muốn có nhiều năng lượng hơn.", "injury"),
      ] },
      back: { en: "Ah, office life! We'll take it slow. If anything hurts, you stop right away. Deal?", vi: "À, đời văn phòng! Mình tập từ từ thôi. Thấy đau là dừng ngay nhé. Chốt?", choices: [
        c("Deal. How many times a week should I train?", "Chốt. Mình nên tập mấy buổi một tuần?", "plan"),
      ] },
      injury: { en: "Great goal. Any injuries I should know about?", vi: "Mục tiêu hay. Bạn có chấn thương nào mình cần biết không?", choices: [
        c("I hurt my knee a while ago, but it's fine now.", "Trước mình bị đau đầu gối, nhưng giờ ổn rồi.", "knee"),
        c("No, I'm good to go!", "Không, mình sẵn sàng rồi!", "plan", { tip: "“Good to go” = sẵn sàng rồi." }),
      ] },
      knee: { en: "Thanks for telling me. No jumping today, then. We'll start on the bike.", vi: "Cảm ơn bạn đã nói. Vậy hôm nay không nhảy. Ta bắt đầu với xe đạp.", choices: [
        c("Sounds safe. How often should I come?", "Nghe an toàn đấy. Mình nên tới bao lâu một lần?", "plan"),
      ] },
      plan: { en: "Three times a week, thirty minutes each. Warm up first, drink plenty of water, and rest on Sundays.", vi: "Ba buổi một tuần, mỗi buổi ba mươi phút. Khởi động trước, uống nhiều nước và nghỉ Chủ nhật.", choices: [
        c("Three times a week, thirty minutes. I can do that!", "Ba buổi một tuần, ba mươi phút. Mình làm được!", "end1", { fx: [{ goal: "gym" }] }),
        c("What if I miss a day?", "Nếu mình lỡ một buổi thì sao?", "miss"),
      ] },
      miss: { en: "Then you come back the next day. The only bad workout is the one you didn't do.", vi: "Thì hôm sau bạn quay lại. Buổi tập tệ nhất là buổi bạn không tập.", choices: [
        c("I like that! I'll start today.", "Câu đó hay! Mình bắt đầu từ hôm nay.", "end1", { fx: [{ goal: "gym" }] }),
      ] },
      end1: { en: "That's the spirit! Go warm up. I'll check on you in ten minutes.", vi: "Tinh thần phải vậy chứ! Đi khởi động đi. Mười phút nữa mình ra xem." },
    },
  },
  {
    id: "reyes", name: "Captain Reyes", sex: "m", role: "Đội trưởng cứu hỏa", model: "fire_male_06", voice: "am_adam", place: "fire",
    persona: "Captain Reyes, 44, a calm American fire captain. He practises emergency calls with visitors: what is happening, the exact address, whether anyone is hurt or still inside, and staying on the line. He praises clear answers and reminds people that this is only a drill.",
    goals: ["emergency"],
    script: {
      start: { en: "Welcome to the station. Today is open day. Want to see the truck, or practice an emergency call?", vi: "Chào mừng tới trạm. Hôm nay là ngày mở cửa. Bạn muốn xem xe hay tập gọi khẩn cấp?", choices: [
        c("I'd like to practice an emergency call.", "Tôi muốn tập gọi khẩn cấp.", "call"),
        c("Can I see the truck first?", "Cho tôi xem xe trước được không?", "truck"),
      ] },
      truck: { en: "She's a beauty, isn't she? She carries two thousand liters of water and a twenty-meter ladder.", vi: "Đẹp nhỉ? Xe chở hai nghìn lít nước và một chiếc thang hai mươi mét.", choices: [
        c("Impressive! Okay, let's practice that call.", "Ấn tượng thật! Được, mình tập gọi nhé.", "call"),
        c("How fast can you be on the road?", "Các anh lên đường nhanh cỡ nào?", "fast"),
      ] },
      fast: { en: "Under a minute, day or night. But we can only be fast if the caller is clear.", vi: "Chưa tới một phút, ngày hay đêm. Nhưng chỉ nhanh được khi người gọi nói rõ ràng.", choices: [
        c("Then teach me how to call.", "Vậy dạy tôi cách gọi đi.", "call"),
      ] },
      call: { en: "Remember, this is only a drill. Ring, ring. Nine one one, what's your emergency?", vi: "Nhớ nhé, đây chỉ là tập thôi. Reng, reng. 911 đây, có chuyện gì khẩn cấp?", choices: [
        c("There's a fire in my building!", "Tòa nhà của tôi có cháy!", "where"),
        c("I can see smoke coming from a window.", "Tôi thấy khói bốc ra từ cửa sổ.", "where"),
        c("Help! Help! Come now!", "Cứu! Cứu! Tới ngay!", "calm", { tone: "ok", tip: "Hoảng loạn là dễ hiểu, nhưng hãy nói rõ chuyện gì xảy ra: “There's a fire.”" }),
      ] },
      calm: { en: "Take a deep breath. Tell me what's happening.", vi: "Hít thở sâu nào. Cho tôi biết chuyện gì đang xảy ra.", choices: [
        c("Sorry. There's a fire in the kitchen.", "Xin lỗi. Trong bếp đang cháy.", "where"),
      ] },
      where: { en: "Okay. What's the exact address?", vi: "Được. Địa chỉ chính xác là gì?", choices: [
        c("It's 12 Park Street, on the third floor.", "Số 12 phố Park, tầng ba.", "hurt"),
        c("I'm not sure, but it's across from the library.", "Tôi không chắc, nhưng nó đối diện thư viện.", "landmark"),
      ] },
      landmark: { en: "Good thinking. A landmark really helps. Can you see a number on the door?", vi: "Nhanh trí đấy. Có mốc dễ nhận rất hữu ích. Bạn có thấy số nhà trên cửa không?", choices: [
        c("Yes, it's number 12.", "Có, số 12.", "hurt", { tip: "Không nhớ địa chỉ thì hãy tả mốc gần đó: across from, next to, near…" }),
      ] },
      hurt: { en: "Help is on the way. Is anyone hurt? Is anybody still inside?", vi: "Đội cứu hộ đang tới. Có ai bị thương không? Còn ai bên trong không?", choices: [
        c("No one is hurt. Everyone is out of the building.", "Không ai bị thương. Mọi người ra ngoài hết rồi.", "stay"),
        c("My neighbor is still upstairs!", "Hàng xóm của tôi vẫn còn trên lầu!", "neighbor"),
      ] },
      neighbor: { en: "All right. Do not go back in. Tell the firefighters which window when they arrive.", vi: "Được rồi. Đừng quay vào. Khi lính cứu hỏa tới, hãy chỉ cho họ cửa sổ nào.", choices: [
        c("Okay. I'll wait outside and show them.", "Vâng. Tôi sẽ đợi bên ngoài và chỉ cho họ.", "stay"),
      ] },
      stay: { en: "Well done. Stay on the line and keep away from the building.", vi: "Tốt lắm. Giữ máy và đứng xa tòa nhà.", choices: [
        c("I'm at a safe distance now.", "Giờ tôi đã đứng ở chỗ an toàn.", "review", { fx: [{ goal: "emergency" }] }),
      ] },
      review: { en: "And, end of drill! What, where, who. You gave me all three. You could save a life one day.", vi: "Và kết thúc buổi tập! Chuyện gì, ở đâu, có ai. Bạn nói đủ cả ba. Một ngày nào đó bạn có thể cứu một mạng người.", choices: [
        c("Thank you, Captain. I feel much more confident.", "Cảm ơn đội trưởng. Tôi thấy tự tin hơn nhiều.", "end"),
        c("What, where, who. I'll remember that.", "Chuyện gì, ở đâu, có ai. Tôi sẽ nhớ.", "end"),
      ] },
    },
  },

  // ─── Airport district ───────────────────────────────────────────────────
  {
    id: "amelia", name: "Amelia", sex: "f", role: "Nhân viên làm thủ tục bay", model: "pilot_female_02", voice: "af_sky", place: "airport",
    persona: "Amelia, 28, a smiling check-in agent at Skyline Airport. She asks for the passport and booking, how many bags, whether the traveller packed them personally, and seat preference. The flight to Hanoi leaves from gate four and boarding starts at eleven thirty. In the game nobody really flies away.",
    goals: ["flight"],
    script: {
      start: { en: "Good to see you! Where are you flying to today?", vi: "Rất vui được gặp bạn! Hôm nay bạn bay đi đâu?", choices: [
        c("I'm flying to Hanoi. Here's my passport.", "Tôi bay tới Hà Nội. Hộ chiếu của tôi đây.", "bags"),
        c("To Hanoi, but I'm afraid I'm a bit late.", "Tới Hà Nội, nhưng tôi sợ là mình hơi trễ.", "late"),
        c("Hanoi. Quick.", "Hà Nội. Nhanh lên.", "late", { tone: "rude", tip: "Khi vội, hãy nói “I'm in a bit of a hurry. Could you help me, please?”" }),
      ] },
      late: { en: "Don't worry, you're right on time. May I see your passport, please?", vi: "Đừng lo, bạn vừa kịp giờ. Cho tôi xem hộ chiếu nhé?", choices: [
        c("Phew! Here you are.", "Phù! Đây ạ.", "bags"),
      ] },
      bags: { en: "Thank you. How many bags are you checking in?", vi: "Cảm ơn bạn. Bạn ký gửi mấy kiện hành lý?", choices: [
        c("Just this one. The other is my carry-on.", "Chỉ kiện này. Cái kia là hành lý xách tay.", "weight", { tip: "“Check in a bag” = ký gửi. “Carry-on” = xách tay." }),
        c("None. I'm travelling light.", "Không có. Tôi đi gọn nhẹ thôi.", "seat", { tip: "“Travel light” = đi mang ít đồ." }),
      ] },
      weight: { en: "It's two kilos over the limit, I'm afraid. Could you take something out?", vi: "Rất tiếc nó quá hai ký. Bạn bỏ bớt ra được không?", choices: [
        c("Sure. I'll put my jacket in my backpack.", "Được ạ. Tôi cho áo khoác vào ba lô.", "packed"),
        c("How much is the extra charge?", "Phí quá cân là bao nhiêu?", "extra"),
      ] },
      extra: { en: "It's thirty dollars, so I'd really just wear that jacket if I were you!", vi: "Ba mươi đô, nên nếu là bạn, tôi sẽ mặc luôn chiếc áo khoác!", choices: [
        c("Good advice. I'll wear it!", "Lời khuyên hay đấy. Tôi mặc luôn!", "packed", { tip: "“If I were you, I'd…” là mẫu câu cho lời khuyên." }),
      ] },
      packed: { en: "Perfect. Did you pack this bag yourself?", vi: "Tuyệt. Bạn tự xếp hành lý này chứ?", choices: [
        c("Yes, I packed it myself.", "Vâng, tôi tự xếp.", "seat"),
      ] },
      seat: { en: "Great. Would you prefer a window seat or an aisle seat?", vi: "Tốt rồi. Bạn thích ghế cạnh cửa sổ hay cạnh lối đi?", choices: [
        c("I'd like a window seat, please.", "Cho tôi ghế cạnh cửa sổ.", "pass"),
        c("An aisle seat, please. I like to stretch my legs.", "Ghế cạnh lối đi ạ. Tôi thích duỗi chân.", "pass"),
        c("Could I sit near the front?", "Tôi ngồi gần phía trước được không?", "front"),
      ] },
      front: { en: "Let me see. Yes, there's one left in row six.", vi: "Để tôi xem. Có, còn một chỗ ở hàng sáu.", choices: [
        c("Row six is great. Thank you!", "Hàng sáu là tuyệt rồi. Cảm ơn!", "pass"),
      ] },
      pass: { en: "Here's your boarding pass. Boarding starts at eleven thirty, at gate four.", vi: "Thẻ lên máy bay của bạn đây. Bắt đầu lên máy bay lúc mười một giờ ba mươi, cổng số bốn.", choices: [
        c("Gate four, eleven thirty. Where do I go now?", "Cổng bốn, mười một giờ ba mươi. Giờ tôi đi đâu?", "where", { fx: [{ goal: "flight" }] }),
        c("Gate fourteen?", "Cổng mười bốn ạ?", "gate", { tip: "Four và fourteen dễ nhầm. Hỏi lại là rất đúng." }),
      ] },
      gate: { en: "No, gate four. Just four, not fourteen.", vi: "Không, cổng bốn. Chỉ bốn thôi, không phải mười bốn.", choices: [
        c("Ah, gate four. Thanks for making that clear.", "À, cổng bốn. Cảm ơn bạn đã nói rõ.", "where", { fx: [{ goal: "flight" }] }),
      ] },
      where: { en: "Go through security, just over there. Have a lovely flight!", vi: "Bạn đi qua cửa an ninh, ngay đằng kia. Chúc chuyến bay vui vẻ!" },
    },
  },
  {
    id: "max", name: "Officer Max", sex: "m", role: "Nhân viên an ninh sân bay", model: "security_male_01", voice: "am_eric", place: "airport",
    persona: "Officer Max, 48, a firm but good-humoured American security officer at Skyline Airport. He gives short instructions: laptop and liquids out, belt and jacket off, empty your pockets, walk through, arms out. He explains the rules when asked.",
    goals: ["security"],
    script: {
      start: { en: "Next in line, please. Boarding pass and passport.", vi: "Mời người tiếp theo. Cho xem thẻ lên máy bay và hộ chiếu.", choices: [
        c("Here you are, sir.", "Đây ạ.", "laptop"),
        c("Sorry, where should I put my bag?", "Xin lỗi, tôi để túi ở đâu ạ?", "tray"),
      ] },
      tray: { en: "In one of the gray trays, right there. Laptop out, please.", vi: "Vào một trong các khay xám ở đó. Lấy máy tính ra nhé.", choices: [
        c("Okay. Do I need to take off my shoes?", "Vâng. Tôi có cần cởi giày không?", "shoes"),
        c("I don't have a laptop with me.", "Tôi không mang máy tính.", "liquids"),
      ] },
      laptop: { en: "Thank you. Any laptops, tablets or liquids in your bag?", vi: "Cảm ơn. Trong túi có máy tính, máy tính bảng hay chất lỏng không?", choices: [
        c("Yes, I have a laptop. Should I take it out?", "Có, tôi có máy tính. Tôi lấy ra nhé?", "tray2"),
        c("Just a bottle of water.", "Chỉ có một chai nước.", "liquids"),
      ] },
      tray2: { en: "Yes, in its own tray, please.", vi: "Vâng, để riêng một khay nhé.", choices: [
        c("Got it. Do I need to take off my shoes, too?", "Tôi hiểu rồi. Tôi có cần cởi cả giày không?", "shoes"),
      ] },
      shoes: { en: "Shoes stay on. But take off your belt and your jacket, please.", vi: "Giày thì cứ mang. Nhưng mời bạn cởi thắt lưng và áo khoác.", choices: [
        c("All right. Is this bottle of water okay?", "Vâng. Chai nước này có được không?", "liquids"),
      ] },
      liquids: { en: "Nothing over one hundred milliliters, I'm afraid. You can drink it now or leave it here.", vi: "Rất tiếc không được quá một trăm mililít. Bạn uống luôn hoặc để lại đây.", choices: [
        c("I'll finish it now. I'm thirsty anyway.", "Tôi uống hết luôn. Đằng nào cũng đang khát.", "pockets"),
        c("Can I fill the empty bottle inside?", "Vào trong tôi lấy nước vào chai rỗng được không?", "refill"),
      ] },
      refill: { en: "Sure. There's a water fountain next to gate two.", vi: "Được chứ. Có vòi nước cạnh cổng số hai.", choices: [
        c("Perfect. Thanks for letting me know.", "Tuyệt. Cảm ơn anh đã cho biết.", "pockets"),
      ] },
      pockets: { en: "Anything in your pockets? Keys, coins, phone?", vi: "Trong túi quần áo có gì không? Chìa khóa, tiền xu, điện thoại?", choices: [
        c("Oh, my keys. I almost forgot!", "Ồ, chìa khóa. Suýt nữa quên!", "walk"),
        c("No, my pockets are empty.", "Không, túi tôi trống rỗng.", "walk"),
      ] },
      walk: { en: "Now walk through slowly, please. Beep! Could you lift your arms?", vi: "Giờ bước qua chầm chậm nhé. Bíp! Bạn giơ hai tay lên được không?", choices: [
        c("Sure. I think it's my watch.", "Vâng. Chắc là do đồng hồ của tôi.", "clear", { fx: [{ goal: "security" }] }),
        c("Of course. Is something wrong?", "Tất nhiên. Có vấn đề gì không ạ?", "clear", { fx: [{ goal: "security" }] }),
      ] },
      clear: { en: "Just your watch. You're all clear. Don't forget your things on the other side.", vi: "Chỉ là đồng hồ thôi. Xong rồi. Đừng quên đồ ở phía bên kia nhé.", choices: [
        c("Thank you, officer. Have a good day!", "Cảm ơn anh. Chúc anh một ngày tốt lành!", "end"),
      ] },
    },
  },
  {
    id: "blake", name: "Captain Blake", sex: "m", role: "Cơ trưởng", model: "pilot_male_01", voice: "bm_george", place: "airport",
    persona: "Captain Blake, 50, a reassuring British airline captain waiting in the departure lounge. His flight is delayed by about forty minutes because of thick fog at the other airport. He enjoys explaining flying to nervous passengers.",
    goals: ["delay"],
    script: {
      start: { en: "Hello there. Admiring the plane? She's a lovely machine.", vi: "Chào bạn. Đang ngắm máy bay à? Một cỗ máy tuyệt đẹp.", choices: [
        c("Yes! But why has our flight been delayed?", "Vâng! Nhưng vì sao chuyến bay của chúng tôi bị hoãn vậy?", "fog"),
        c("It's beautiful. Are you the captain?", "Đẹp quá. Ông là cơ trưởng ạ?", "captain"),
        c("Actually, I'm a little afraid of flying.", "Thật ra tôi hơi sợ đi máy bay.", "afraid"),
      ] },
      captain: { en: "I am, for the last twenty-two years. I still love every take-off.", vi: "Đúng vậy, suốt hai mươi hai năm qua. Lần cất cánh nào tôi cũng thích.", choices: [
        c("That's incredible. Do you know why we're delayed?", "Thật đáng nể. Ông biết vì sao bị hoãn không ạ?", "fog"),
        c("What's the best part of your job?", "Phần thích nhất trong công việc của ông là gì?", "best"),
      ] },
      best: { en: "Sunrise above the clouds. No office in the world has a better view.", vi: "Mặt trời mọc trên tầng mây. Không văn phòng nào trên đời có tầm nhìn đẹp hơn.", choices: [
        c("I can imagine! By the way, when will we leave?", "Tôi hình dung được! Nhân tiện, khi nào ta khởi hành?", "fog"),
      ] },
      afraid: { en: "That's very common. Remember, flying is the safest way to travel. The bumps are like small waves under a boat.", vi: "Chuyện rất thường gặp. Hãy nhớ bay là cách đi lại an toàn nhất. Những cú xóc chỉ như sóng nhỏ dưới thuyền.", choices: [
        c("That makes me feel better. Is the delay serious?", "Nghe vậy tôi thấy đỡ hơn. Việc hoãn có nghiêm trọng không?", "fog"),
      ] },
      fog: { en: "There's thick fog at the other airport, so we're waiting for it to clear.", vi: "Sân bay bên kia có sương mù dày, nên chúng tôi đang chờ tan bớt.", choices: [
        c("How long do you think it will take?", "Theo ông mất bao lâu ạ?", "time"),
        c("I see. Safety comes first.", "Tôi hiểu. An toàn là trên hết.", "time", { tip: "“Safety comes first” = an toàn là trên hết." }),
      ] },
      time: { en: "About forty minutes, I should think. We'll make an announcement.", vi: "Tôi nghĩ khoảng bốn mươi phút. Chúng tôi sẽ thông báo.", choices: [
        c("Will I miss my connecting flight?", "Tôi có bị lỡ chuyến bay nối không?", "connection"),
        c("Forty minutes is fine. I'll grab a coffee.", "Bốn mươi phút thì ổn. Tôi đi mua cà phê.", "bye", { fx: [{ goal: "delay" }] }),
      ] },
      connection: { en: "Tell the crew when you board. They'll call ahead, and someone will meet you at the gate.", vi: "Lên máy bay bạn báo cho phi hành đoàn nhé. Họ sẽ gọi trước và có người đón bạn ở cổng.", choices: [
        c("That's a relief. Thank you, Captain.", "Nhẹ cả người. Cảm ơn cơ trưởng.", "bye", { fx: [{ goal: "delay" }] }),
      ] },
      bye: { en: "My pleasure. See you on board!", vi: "Rất hân hạnh. Hẹn gặp trên máy bay!" },
    },
  },
  {
    id: "theo", name: "Theo", sex: "m", role: "Nhân viên rạp phim", model: "male_adult_04", voice: "am_liam", place: "cinema",
    persona: "Theo, 22, a film student who sells tickets at the Starlight Cinema and has an opinion on every movie. Tonight: The Last Train (a thriller, seven o'clock) and Ocean Blue (an animated family film, seven thirty). Tickets are nine dollars and popcorn is five.",
    sells: ["movie", "popcorn"], goals: ["movie"],
    script: {
      start: { en: "Welcome to the Starlight! What are you guys watching tonight?", vi: "Chào mừng tới Starlight! Tối nay bạn xem gì nào?", choices: [
        c("What's on?", "Đang chiếu phim gì vậy?", "whatson", { tip: "“What's on?” = đang chiếu gì, có gì xem không?" }),
        c("One ticket for The Last Train, please.", "Cho mình một vé phim The Last Train.", "seat"),
        c("What would you recommend?", "Bạn gợi ý phim nào?", "whatson"),
      ] },
      whatson: { en: "We've got The Last Train, that's a thriller, and Ocean Blue, which is animated. I've seen both twice.", vi: "Có The Last Train, phim giật gân, và Ocean Blue, phim hoạt hình. Mình xem cả hai, mỗi phim hai lần.", choices: [
        c("What's The Last Train about?", "The Last Train nói về gì vậy?", "about"),
        c("Is Ocean Blue good for adults, too?", "Ocean Blue người lớn xem có hay không?", "ocean"),
      ] },
      about: { en: "A woman wakes up on a train, and nobody on board remembers getting on. No spoilers, but wow.", vi: "Một phụ nữ tỉnh dậy trên tàu, và không ai trên tàu nhớ mình đã lên lúc nào. Không tiết lộ đâu, nhưng đỉnh lắm.", choices: [
        c("I'm sold! One ticket, please.", "Thuyết phục rồi! Cho mình một vé.", "seat", { tip: "“I'm sold!” = bạn thuyết phục được tôi rồi." }),
        c("Is it very scary? I don't like horror films.", "Có đáng sợ lắm không? Mình không thích phim kinh dị.", "scary"),
      ] },
      scary: { en: "It's tense, but there's no blood. If you want something relaxing, go for Ocean Blue.", vi: "Hồi hộp thôi, không máu me. Muốn thư giãn thì chọn Ocean Blue.", choices: [
        c("Ocean Blue it is, then.", "Vậy thì Ocean Blue.", "seat"),
        c("I can handle tense. The Last Train, please.", "Hồi hộp thì mình chịu được. Cho mình The Last Train.", "seat"),
      ] },
      ocean: { en: "Honestly? I cried at the end. Don't tell anyone.", vi: "Nói thật nhé? Mình khóc đoạn cuối đấy. Đừng kể ai nha.", choices: [
        c("Your secret is safe with me. One ticket, please.", "Mình giữ bí mật cho. Cho mình một vé.", "seat"),
      ] },
      seat: { en: "Nice. Where would you like to sit? Front, middle or back?", vi: "Tuyệt. Bạn muốn ngồi đâu? Trước, giữa hay sau?", choices: [
        c("Somewhere in the middle, please.", "Khoảng giữa nhé.", "pay"),
        c("At the back, please. I'm tall.", "Phía sau nhé. Mình cao.", "pay"),
        c("Is there anywhere with extra legroom?", "Có chỗ nào để chân rộng hơn không?", "pay"),
      ] },
      pay: { en: "Done. Row F, seat ten. That's nine dollars. Want some popcorn with that?", vi: "Xong. Hàng F, ghế mười. Chín đô nhé. Lấy thêm bắp rang không?", choices: [
        c("Yes, please. One popcorn.", "Có ạ. Cho mình một phần bắp.", "sweet", { fx: [{ buy: "movie" }, { buy: "popcorn" }, { goal: "movie" }] }),
        c("No, thanks. Just the ticket.", "Không, cảm ơn. Mình chỉ lấy vé.", "bye", { fx: [{ buy: "movie" }, { goal: "movie" }] }),
      ] },
      sweet: { en: "Sweet or salty?", vi: "Ngọt hay mặn?", choices: [
        c("Can I have half and half?", "Cho mình nửa nọ nửa kia được không?", "bye", { tip: "“Half and half” = mỗi thứ một nửa." }),
        c("Salty, please.", "Vị mặn nhé.", "bye"),
      ] },
      bye: { en: "You got it. Screen two, on the right. Phones off, and enjoy the show!", vi: "Có ngay. Phòng chiếu số hai, bên phải. Tắt điện thoại và xem phim vui nhé!" },
    },
  },
  {
    id: "mike", name: "Big Mike", sex: "m", role: "Công nhân xây dựng", model: "construction_male_07", voice: "am_onyx", place: "site",
    persona: "Big Mike, 40, a loud, friendly American construction worker who keeps people away from the site. The road ahead is closed until Friday. To reach the airport, people walk back to the corner, turn left and follow the yellow signs. He insists on hard hats.",
    goals: ["detour"],
    script: {
      start: { en: "Whoa, hold on there! You can't come through here. It's not safe.", vi: "Ối, dừng lại đã! Không đi qua đây được đâu. Nguy hiểm lắm.", choices: [
        c("Oh, sorry! I didn't see the sign.", "Ồ, xin lỗi! Tôi không thấy biển báo.", "where"),
        c("Is there another way around?", "Có lối nào khác không anh?", "where"),
        c("What are you building here?", "Các anh đang xây gì ở đây vậy?", "building"),
      ] },
      building: { en: "A brand-new hospital. Six floors, open next spring. Pretty cool, huh?", vi: "Một bệnh viện mới toanh. Sáu tầng, mùa xuân năm sau mở cửa. Hay nhỉ?", choices: [
        c("That's great news for the city. How do I get past?", "Tin vui cho thành phố. Tôi đi qua bằng lối nào?", "where"),
        c("Can I come in and take a look?", "Tôi vào xem được không?", "look"),
      ] },
      look: { en: "Not without one of these on your head. No hard hat, no entry. Those are the rules.", vi: "Không đội cái này thì không được. Không mũ bảo hộ thì miễn vào. Luật là vậy.", choices: [
        c("Fair enough. Could you tell me the way to the airport?", "Hợp lý thôi. Anh chỉ tôi đường tới sân bay được không?", "way", { tip: "“Fair enough” = hợp lý, được thôi." }),
      ] },
      where: { en: "No problem. Where are you headed?", vi: "Không sao. Bạn đang đi đâu?", choices: [
        c("I'm trying to get to the airport.", "Tôi đang tìm đường tới sân bay.", "way"),
        c("To the cinema. Am I close?", "Tới rạp phim. Tôi sắp tới chưa?", "cinema"),
      ] },
      cinema: { en: "Not far! Go straight past the airport, and you'll see the big purple sign.", vi: "Không xa! Đi thẳng qua sân bay là thấy bảng hiệu tím lớn.", choices: [
        c("Past the airport, big purple sign. And how do I get to the airport?", "Qua sân bay, bảng tím lớn. Còn tới sân bay thì đi thế nào?", "way"),
      ] },
      way: { en: "Easy. Walk back to the corner, cross at the lights, and follow the yellow signs.", vi: "Dễ thôi. Quay lại góc đường, băng qua ở chỗ đèn, rồi đi theo biển vàng.", choices: [
        c("Back to the corner, cross, then yellow signs. Right?", "Quay lại góc đường, băng qua, rồi theo biển vàng. Đúng không?", "yes", { fx: [{ goal: "detour" }], tip: "Nhắc lại chỉ dẫn rồi hỏi “Right?” để chắc chắn." }),
        c("Sorry, it's really loud here. Could you say that again?", "Xin lỗi, ở đây ồn quá. Anh nói lại được không?", "again"),
      ] },
      again: { en: "Sure! Corner! Cross! Yellow signs!", vi: "Được! Góc đường! Băng qua! Biển vàng!", choices: [
        c("Ha, that was very clear. Thanks!", "Ha, quá rõ luôn. Cảm ơn anh!", "yes", { fx: [{ goal: "detour" }] }),
      ] },
      yes: { en: "You got it. The road opens again on Friday. Watch your step!", vi: "Chuẩn rồi. Thứ Sáu đường mở lại. Đi cẩn thận nhé!", choices: [
        c("Thanks, Mike. Stay safe up there!", "Cảm ơn Mike. Làm việc an toàn nhé!", "end"),
      ] },
    },
  },

  // ─── Beach ──────────────────────────────────────────────────────────────
  {
    id: "lily", name: "Lily", sex: "f", role: "Cô bán kem", model: "female_adult_12", voice: "af_bella", place: "beach",
    persona: "Lily, 21, a bubbly American student who sells ice cream at the beach in her summer job. One cone is three dollars fifty. Flavours: mango, vanilla, chocolate and coconut. She lets people taste before they buy.",
    sells: ["icecream"], goals: ["icecream"],
    script: {
      start: { en: "Hi! It's so hot today, right? Can I get you some ice cream?", vi: "Chào bạn! Hôm nay nóng quá nhỉ? Bạn ăn kem không?", choices: [
        c("Yes, please! What flavors do you have?", "Có chứ! Bạn có những vị nào?", "flavors"),
        c("It's boiling! What's the most refreshing one?", "Nóng như đổ lửa! Vị nào mát nhất vậy?", "mango", { tip: "“It's boiling” = nóng như đun sôi, cách nói trời rất nóng." }),
        c("Ice cream.", "Kem.", "flavors", { tone: "rude", tip: RUDE }),
      ] },
      flavors: { en: "Mango, vanilla, chocolate and coconut. They're all homemade.", vi: "Xoài, vani, sô-cô-la và dừa. Tất cả đều nhà làm.", choices: [
        c("Could I try the mango one?", "Mình thử vị xoài được không?", "taste"),
        c("I can't decide! Which one is your favorite?", "Khó chọn quá! Bạn thích vị nào nhất?", "mango"),
        c("Two scoops of coconut, please.", "Cho mình hai viên vị dừa.", "cone"),
      ] },
      mango: { en: "Mango, one hundred percent. It tastes like vacation.", vi: "Xoài, một trăm phần trăm. Ăn vào như đang đi nghỉ vậy.", choices: [
        c("Vacation in a cone? I'll have that!", "Kỳ nghỉ trong chiếc ốc quế? Cho mình vị đó!", "cone"),
        c("Mango reminds me of home.", "Xoài làm mình nhớ nhà.", "home", { tip: "“Remind me of…” = làm tôi nhớ tới…" }),
      ] },
      home: { en: "Aw! Then this one's a double scoop. Same price, just for you.", vi: "Ôi! Vậy mình cho hai viên. Giá vẫn vậy, dành riêng cho bạn.", choices: [
        c("That's so nice of you. Thank you!", "Bạn dễ thương quá. Cảm ơn nhé!", "cone"),
      ] },
      taste: { en: "Sure, here's a little spoon. What do you think?", vi: "Được chứ, thìa nhỏ đây. Bạn thấy sao?", choices: [
        c("Mmm, that's so good! I'll have that one.", "Ưm, ngon quá! Mình lấy vị đó.", "cone"),
        c("It's nice, but a little too sweet. Coconut, please.", "Ngon, nhưng hơi ngọt. Cho mình vị dừa.", "cone"),
      ] },
      cone: { en: "Coming right up! In a cup or a cone?", vi: "Có ngay! Ly hay ốc quế?", choices: [
        c("A cone, please.", "Ốc quế nhé.", "pay"),
        c("A cup, please. Cones always drip on me.", "Ly nhé. Ốc quế lúc nào cũng chảy ra tay mình.", "pay"),
      ] },
      pay: { en: "That's three fifty. Eat it fast before it melts!", vi: "Ba đô rưỡi nhé. Ăn nhanh kẻo chảy!", choices: [
        c("Here you go. It looks amazing!", "Tiền đây. Trông ngon quá!", "bye", { fx: [{ buy: "icecream" }, { goal: "icecream" }] }),
      ] },
      bye: { en: "Enjoy! And watch out for the seagulls. They love ice cream, too.", vi: "Ăn ngon nhé! Coi chừng hải âu. Chúng cũng mê kem lắm." },
    },
  },
  {
    id: "dylan", name: "Dylan", sex: "m", role: "Nhân viên cứu hộ bãi biển", model: "sports_male_04", voice: "am_echo", place: "beach",
    persona: "Dylan, 26, a relaxed but responsible American lifeguard. Rules: swim between the yellow flags, red flag means no swimming, stay out for thirty minutes if there is lightning, use sunscreen. He never lets anyone swim near the pier.",
    goals: ["swim"],
    script: {
      start: { en: "Hey, how's it going? Planning to go in the water?", vi: "Chào, khỏe không? Bạn định xuống nước à?", choices: [
        c("Yes. Is it safe to swim here?", "Vâng. Bơi ở đây có an toàn không?", "flags"),
        c("I'm not a strong swimmer. Is that okay?", "Tôi bơi không giỏi lắm. Có sao không?", "weak"),
        c("No, I'm just enjoying the sun.", "Không, tôi chỉ tắm nắng thôi.", "sun"),
      ] },
      sun: { en: "Good plan. Did you put on sunscreen? The sun is stronger than it looks.", vi: "Hay đấy. Bạn bôi kem chống nắng chưa? Nắng gắt hơn vẻ ngoài đấy.", choices: [
        c("Oh no, I forgot! Thanks for reminding me.", "Ôi, tôi quên mất! Cảm ơn anh đã nhắc.", "flags0"),
        c("Yes, I did. Where can I swim later?", "Tôi bôi rồi. Lát nữa tôi bơi ở đâu được?", "flags"),
      ] },
      flags0: { en: "No worries. And if you go in later, look for the flags.", vi: "Không sao. Lát nữa xuống nước thì để ý các lá cờ nhé.", choices: [
        c("What do the flags mean?", "Các lá cờ nghĩa là gì?", "flags"),
      ] },
      weak: { en: "Thanks for being honest. Stay where you can stand, and stay close to me.", vi: "Cảm ơn bạn đã nói thật. Chỉ ở chỗ chân còn chạm đáy, và ở gần tôi nhé.", choices: [
        c("Okay. Which part of the beach is best?", "Vâng. Khu nào của bãi biển là tốt nhất?", "flags"),
      ] },
      flags: { en: "Swim between the two yellow flags. If you see a red flag, stay out of the water.", vi: "Bơi giữa hai lá cờ vàng. Nếu thấy cờ đỏ thì đừng xuống nước.", choices: [
        c("Between the yellow flags, never on red. Got it.", "Giữa hai cờ vàng, cờ đỏ thì không. Tôi hiểu rồi.", "current", { fx: [{ goal: "swim" }] }),
        c("Why can't I swim near the pier?", "Sao không được bơi gần cầu cảng?", "pier"),
      ] },
      pier: { en: "There's a strong current under it. It can pull you out in seconds.", vi: "Bên dưới có dòng chảy mạnh. Nó có thể kéo bạn ra xa trong vài giây.", choices: [
        c("Wow, I had no idea. I'll stay between the flags.", "Ôi, tôi không hề biết. Tôi sẽ ở giữa hai lá cờ.", "current", { fx: [{ goal: "swim" }], tip: "“I had no idea” = tôi không hề biết." }),
      ] },
      current: { en: "Perfect. And if you ever get tired, float on your back and wave one arm. I'll see you.", vi: "Tuyệt. Nếu thấy mệt, hãy nằm ngửa nổi lên và vẫy một tay. Tôi sẽ thấy bạn.", choices: [
        c("Float and wave. That's good to know.", "Nằm nổi và vẫy tay. Biết vậy tốt quá.", "bye"),
        c("Have you ever saved anyone?", "Anh đã cứu ai bao giờ chưa?", "saved", { tip: "“Have you ever…?” hỏi về trải nghiệm từ trước tới nay." }),
      ] },
      saved: { en: "Eleven people and one very surprised dog.", vi: "Mười một người và một chú chó rất ngạc nhiên.", choices: [
        c("Ha! You're a hero. Thanks, Dylan!", "Ha! Anh đúng là người hùng. Cảm ơn Dylan!", "bye"),
      ] },
      bye: { en: "Have fun, and stay safe!", vi: "Chơi vui và nhớ an toàn nhé!" },
    },
  },
  {
    id: "timmy", name: "Timmy", sex: "m", role: "Cậu bé đi lạc", model: "male_child_01", voice: "af_jessica", place: "beach",
    persona: "Timmy, 9, a polite American boy who has lost his mom on the beach. He is worried but brave. His mom wears a big hat and has a red bag; he last saw her near the ice cream stand. He should end up calm, with the learner taking him to the lifeguard or finding his mom at the ice cream stand. Keep it gentle and hopeful.",
    goals: ["lostchild"],
    script: {
      start: { en: "Excuse me. I can't find my mom. I was looking at a crab, and then she was gone.", vi: "Xin lỗi ạ. Con không tìm thấy mẹ. Con đang ngắm con cua, rồi mẹ đâu mất.", choices: [
        c("Oh no! Don't worry. I'll help you find her.", "Ôi! Đừng lo. Mình sẽ giúp em tìm mẹ.", "name"),
        c("It's going to be okay. What's your name?", "Sẽ ổn thôi mà. Em tên gì?", "name", { tip: "“It's going to be okay” là câu trấn an rất ấm áp." }),
        c("Go and ask somebody else.", "Đi hỏi người khác đi.", "sad", { tone: "rude", tip: "Với một em nhỏ đi lạc, hãy nói “Don't worry. I'll help you.”" }),
      ] },
      sad: { en: "Oh. Okay. Nobody wants to help me.", vi: "Dạ. Vâng. Chẳng ai muốn giúp con cả.", choices: [
        c("Wait, I'm sorry. Of course I'll help you!", "Khoan, mình xin lỗi. Tất nhiên mình sẽ giúp em!", "name"),
      ] },
      name: { en: "I'm Timmy. I'm nine. Thank you for being nice.", vi: "Con là Timmy. Con chín tuổi. Cảm ơn vì đã tốt với con.", choices: [
        c("Nice to meet you, Timmy. What does your mom look like?", "Rất vui được gặp em, Timmy. Mẹ em trông thế nào?", "look", { tip: "“What does she look like?” hỏi ngoại hình. “What is she like?” hỏi tính cách." }),
        c("Where did you last see her?", "Lần cuối em thấy mẹ là ở đâu?", "where"),
      ] },
      look: { en: "She has long brown hair and a big hat. And a red bag!", vi: "Mẹ tóc nâu dài và đội mũ to. Có túi màu đỏ nữa!", choices: [
        c("A big hat and a red bag. And where did you last see her?", "Mũ to và túi đỏ. Lần cuối em thấy mẹ ở đâu?", "where2"),
      ] },
      where: { en: "By the ice cream stand. I wanted mango.", vi: "Chỗ quầy kem ạ. Con muốn ăn vị xoài.", choices: [
        c("Good job remembering that. What is she wearing?", "Em nhớ giỏi lắm. Mẹ em mặc gì?", "look2"),
      ] },
      where2: { en: "By the ice cream stand. Do you think she's angry with me?", vi: "Chỗ quầy kem ạ. Mẹ có giận con không?", choices: [
        c("Not at all. She's probably looking for you, too.", "Không đâu. Chắc mẹ cũng đang tìm em.", "plan"),
      ] },
      look2: { en: "A big hat, and she has a red bag. Do you think she's angry with me?", vi: "Mẹ đội mũ to và có túi đỏ. Mẹ có giận con không?", choices: [
        c("Of course not. She'll be so happy to see you.", "Tất nhiên là không. Mẹ sẽ mừng lắm khi thấy em.", "plan"),
      ] },
      plan: { en: "Okay. What should we do?", vi: "Dạ. Giờ mình làm gì ạ?", choices: [
        c("Let's go to the lifeguard. He can call her on the speaker.", "Mình tới chỗ chú cứu hộ nhé. Chú ấy gọi loa tìm mẹ được.", "call", { fx: [{ goal: "lostchild" }] }),
        c("Let's stay here where she can see us, and I'll call for help.", "Mình đứng đây cho mẹ dễ thấy, mình sẽ gọi người giúp.", "call", { fx: [{ goal: "lostchild" }], tip: "Với trẻ đi lạc, đứng yên một chỗ và báo cứu hộ là cách an toàn nhất." }),
      ] },
      call: { en: "Hey, I see a big hat! That's her! Mom! Mom, I'm here!", vi: "Ơ, con thấy cái mũ to! Mẹ kìa! Mẹ ơi! Con ở đây!", choices: [
        c("There she is! I'm so glad, Timmy.", "Mẹ kia rồi! Mừng quá, Timmy.", "bye"),
        c("Next time, hold her hand, okay?", "Lần sau nhớ nắm tay mẹ nhé?", "bye"),
      ] },
      bye: { en: "Thank you so much! You're the best!", vi: "Cảm ơn nhiều lắm ạ! Bạn là số một!" },
    },
  },
  {
    id: "pete", name: "Pete", sex: "m", role: "Ông câu cá", model: "male_adult_05", voice: "bm_lewis", place: "pier",
    persona: "Pete, 64, a retired British sailor who fishes at the end of the Old Pier every day. He talks slowly, loves the tall ship and the big wheel, exaggerates the size of his fish and asks people about their own hobbies.",
    goals: ["fishing"],
    script: {
      start: { en: "Shh. Not so loud, you'll scare the fish. Lovely view, isn't it?", vi: "Suỵt. Khẽ thôi, cá sợ mất. Cảnh đẹp nhỉ?", choices: [
        c("It's stunning. Have you caught anything today?", "Đẹp mê hồn ạ. Hôm nay ông câu được con nào chưa?", "caught"),
        c("Sorry! How long have you been fishing here?", "Cháu xin lỗi! Ông câu cá ở đây bao lâu rồi ạ?", "long"),
        c("Is that a real ship over there?", "Kia là tàu thật hả ông?", "ship"),
      ] },
      ship: { en: "She certainly is. A copy of an old trading ship. I sailed on her once, all the way to Portugal.", vi: "Thật chứ. Bản sao của một tàu buôn cổ. Ông từng đi trên nó, tới tận Bồ Đào Nha.", choices: [
        c("You were a sailor? That must have been exciting!", "Ông từng là thủy thủ ạ? Chắc là thú vị lắm!", "sailor", { tip: "“That must have been…” dùng để đoán về chuyện đã qua." }),
      ] },
      sailor: { en: "For thirty years. Now I only chase fish. What do you do in your free time?", vi: "Ba mươi năm. Giờ ông chỉ đuổi theo cá thôi. Lúc rảnh cháu làm gì?", choices: [
        c("I'm learning English, and I love taking photos.", "Cháu học tiếng Anh, và cháu thích chụp ảnh.", "hobby"),
        c("I play games and listen to music.", "Cháu chơi game và nghe nhạc.", "hobby"),
      ] },
      caught: { en: "One old boot and a fish this big! Well, maybe a little smaller.", vi: "Một chiếc ủng cũ và một con cá to thế này! Ờ, có lẽ nhỏ hơn chút.", choices: [
        c("Ha! I believe you, Pete. What's your secret?", "Ha! Cháu tin ông mà. Bí quyết của ông là gì ạ?", "secret"),
        c("What kind of fish was it?", "Đó là cá gì vậy ông?", "kind"),
      ] },
      kind: { en: "A sea bass. I let him go. He looked like he had a family.", vi: "Cá vược biển. Ông thả rồi. Trông nó như có gia đình.", choices: [
        c("That's sweet of you. Do you come here every day?", "Ông tốt bụng quá. Ngày nào ông cũng ra đây ạ?", "long"),
      ] },
      long: { en: "Every day since I retired. Rain or shine.", vi: "Ngày nào cũng ra từ hồi nghỉ hưu. Mưa hay nắng cũng vậy.", choices: [
        c("Don't you ever get bored?", "Ông không bao giờ thấy chán ạ?", "secret"),
        c("What did you do before you retired?", "Trước khi nghỉ hưu ông làm gì ạ?", "sailor", { tip: "“Rain or shine” = dù mưa hay nắng." }),
      ] },
      secret: { en: "Patience, my friend. The sea always gives you something if you wait. And you? Any hobbies?", vi: "Kiên nhẫn, bạn ạ. Chờ đợi thì biển luôn cho ta điều gì đó. Còn cháu? Có sở thích gì không?", choices: [
        c("I'm really into cooking these days.", "Dạo này cháu mê nấu ăn lắm.", "hobby", { tip: "“I'm really into…” = tôi rất mê…" }),
        c("I'd like to learn how to fish!", "Cháu muốn học câu cá!", "learn"),
      ] },
      learn: { en: "Then sit down! Hold the rod like this, look at the water, and don't think too much.", vi: "Vậy ngồi xuống đây! Cầm cần thế này, nhìn mặt nước và đừng nghĩ nhiều.", choices: [
        c("Like this? This is really relaxing.", "Thế này ạ? Thư giãn thật đấy.", "bye", { fx: [{ goal: "fishing" }] }),
      ] },
      hobby: { en: "Good for you. A person without a hobby is like a boat without a sail.", vi: "Tốt lắm. Người không có sở thích như thuyền không có buồm.", choices: [
        c("I'll remember that one. Have you ever been to Vietnam?", "Cháu sẽ nhớ câu đó. Ông tới Việt Nam bao giờ chưa?", "vietnam"),
        c("That's a lovely way to put it. Good luck today!", "Ông nói hay quá. Chúc ông hôm nay may mắn!", "bye", { fx: [{ goal: "fishing" }] }),
      ] },
      vietnam: { en: "Once, in Ha Long Bay. I've never seen water so green. I'd go back tomorrow.", vi: "Một lần, ở vịnh Hạ Long. Ông chưa từng thấy nước nào xanh như vậy. Mai quay lại cũng được.", choices: [
        c("You should! It was great talking to you.", "Ông nên quay lại! Trò chuyện với ông vui lắm.", "bye", { fx: [{ goal: "fishing" }] }),
      ] },
      bye: { en: "Come back any time. And try the big wheel. You can see the whole city from up there.", vi: "Lúc nào cũng quay lại nhé. Thử vòng quay lớn đi. Trên đó nhìn được cả thành phố." },
    },
  },
];
