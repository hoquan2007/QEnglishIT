import type { Beat, Npc } from "./types";
import { DISTRICT_NPCS } from "./npcs-districts.ts";
import { RUDE, c } from "./say.ts";

// Every line here is spoken with a pre-generated voice (see scripts/audio/speech-lines.mts).
// After editing any English text, run `npm run speech` so the new line gets its audio.


const DRINKS: [string, string][] = [["latte", "latte"], ["cappuccino", "cappuccino"], ["americano", "americano"]];
const drinkBeats = Object.fromEntries(DRINKS.flatMap(([id, name]): [string, Beat][] => [
  [`size_${id}`, { en: `Good choice. What size would you like for your ${name}?`, vi: `Chọn hay đấy. Bạn muốn ly ${name} cỡ nào?`, choices: [
    c("A medium, please.", "Cỡ vừa nhé.", `temp_${id}`),
    c("What sizes do you have?", "Quán có những cỡ nào?", `sizes_${id}`),
    c("Big.", "To.", `temp_${id}`, { tone: "ok", tip: "Người bản ngữ nói “A large, please”, không nói “big” khi gọi đồ uống." }),
  ] }],
  [`sizes_${id}`, { en: "We have small, medium and large. Medium is the most popular.", vi: "Quán có cỡ nhỏ, vừa và lớn. Cỡ vừa được gọi nhiều nhất.", choices: [
    c("I'll go with a small, then.", "Vậy cho mình cỡ nhỏ.", `temp_${id}`, { tip: "“I'll go with…” là cách tự nhiên để chốt lựa chọn." }),
    c("Medium sounds good.", "Cỡ vừa được đấy.", `temp_${id}`),
    c("A large one, please.", "Cho mình cỡ lớn.", `temp_${id}`),
  ] }],
  [`temp_${id}`, { en: "Sure. Hot or iced?", vi: "Được chứ. Nóng hay đá?", choices: [
    c("Could I have it iced, please?", "Cho mình uống đá được không?", `togo_${id}`),
    c("Hot, please.", "Nóng nhé.", `togo_${id}`),
  ] }],
  [`togo_${id}`, { en: "And is that for here or to go?", vi: "Bạn uống ở đây hay mang đi?", choices: [
    c("To go, please.", "Cho mình mang đi.", `name_${id}`, { tip: "Người Mỹ nói “to go”, người Anh nói “takeaway”." }),
    c("For here, thanks.", "Mình uống ở đây, cảm ơn.", `name_${id}`),
  ] }],
  [`name_${id}`, { en: "Great. Can I get a name for the order?", vi: "Tuyệt. Cho mình xin tên để ghi lên ly nhé?", choices: [
    c("It's {name}.", "Mình là {name}.", `pay_${id}`),
    c("Sure, it's {name}. How much is it?", "Được chứ, mình là {name}. Bao nhiêu tiền vậy?", `pay_${id}`),
  ] }],
  [`pay_${id}`, { en: "Perfect. You can pay here whenever you're ready. Cash or card?", vi: "Tuyệt. Bạn thanh toán ở đây nhé. Tiền mặt hay thẻ?", choices: [
    c("Card, please. Here you go.", "Thẻ nhé. Đây ạ.", "done", { fx: [{ buy: id }, { goal: "coffee" }], tip: "“Here you go” dùng khi đưa thứ gì đó cho người khác." }),
    c("I'll pay in cash.", "Mình trả tiền mặt.", "done", { fx: [{ buy: id }, { goal: "coffee" }] }),
  ] }],
]));

const DOWNTOWN: Npc[] = [
  {
    id: "emma", name: "Emma", sex: "f", role: "Nhân viên pha chế", model: "female_adult_01", voice: "af_heart", place: "cafe",
    persona: "Emma, 24, a cheerful American barista at Sunrise Coffee. She loves small talk, asks size, hot or iced, for here or to go, and a name for the cup. She sometimes needs help with a shift.",
    sells: ["latte", "cappuccino", "americano", "croissant"], goals: ["coffee", "shift"],
    script: {
      start: { en: "Hi there! Welcome to Sunrise Coffee. What can I get for you?", vi: "Chào bạn! Chào mừng tới Sunrise Coffee. Bạn dùng gì ạ?", choices: [
        c("Can I get a latte, please?", "Cho mình một ly latte nhé?", "size_latte"),
        c("I'd like a cappuccino, please.", "Mình muốn một ly cappuccino.", "size_cappuccino"),
        c("What do you recommend?", "Bạn gợi ý món nào?", "recommend"),
        c("Give me coffee.", "Đưa cà phê đây.", "rude", { tone: "rude", tip: RUDE }),
        c("Are you hiring at the moment?", "Quán mình có đang tuyển người không?", "job"),
      ] },
      rude: { en: "Um, okay. We have a few kinds. Which one would you like?", vi: "Ờ, được thôi. Quán có vài loại. Bạn muốn loại nào?", choices: [
        c("Sorry about that. Could I have an americano, please?", "Xin lỗi nhé. Cho mình một americano được không?", "size_americano", { tip: "Xin lỗi rồi nói lại lịch sự: rất tốt!" }),
        c("A latte, please.", "Một latte nhé.", "size_latte"),
      ] },
      recommend: { en: "Our latte is really popular, and the croissants just came out of the oven.", vi: "Latte của quán được chuộng lắm, còn bánh sừng bò vừa ra lò xong.", choices: [
        c("That sounds great. I'll have a latte.", "Nghe hấp dẫn đấy. Cho mình một latte.", "size_latte"),
        c("Ooh, a croissant, please.", "Ồ, cho mình một bánh sừng bò.", "croissant", { fx: [{ buy: "croissant" }] }),
        c("I'll just have an americano, thanks.", "Mình chỉ uống americano thôi, cảm ơn.", "size_americano"),
      ] },
      croissant: { en: "Here you are, nice and warm. Would you like a drink with that?", vi: "Của bạn đây, còn nóng nhé. Bạn dùng thêm đồ uống không?", choices: [
        c("Yes, a cappuccino, please.", "Có, cho mình một cappuccino.", "size_cappuccino"),
        c("No, that's all, thank you.", "Không, vậy thôi, cảm ơn bạn.", "bye"),
      ] },
      ...drinkBeats,
      done: { en: "Thank you! Your drink will be ready in just a minute. Have a wonderful day!", vi: "Cảm ơn bạn! Đồ uống sẽ xong trong một phút nữa. Chúc bạn một ngày tuyệt vời!", choices: [
        c("Thanks, you too!", "Cảm ơn, bạn cũng vậy nhé!", "end", { tip: "“You too!” là cách đáp lại lời chúc." }),
      ] },
      job: { en: "Actually, yes! My coworker called in sick. Have you worked in a café before?", vi: "Thật ra là có! Đồng nghiệp của mình xin nghỉ ốm. Bạn từng làm ở quán cà phê chưa?", choices: [
        c("No, but I'm a fast learner.", "Chưa, nhưng mình học nhanh lắm.", "job2", { tip: "“I'm a fast learner” rất hữu ích khi xin việc mà chưa có kinh nghiệm." }),
        c("Yes, I worked in one back home.", "Rồi, mình từng làm ở quê.", "job2"),
      ] },
      job2: { en: "Perfect. Just listen carefully to each customer and make exactly what they order. Ready to start?", vi: "Tuyệt. Cứ nghe kỹ từng khách và làm đúng món họ gọi. Sẵn sàng chưa?", choices: [
        c("I can start right away!", "Mình có thể bắt đầu ngay!", "end", { fx: [{ shift: true }] }),
        c("Maybe later. I need a minute.", "Để lát nữa nhé. Cho mình ít phút.", "bye"),
      ] },
      bye: { en: "No problem. Just come back anytime!", vi: "Không sao. Cứ quay lại bất cứ lúc nào nhé!" },
    },
  },
  {
    id: "tom", name: "Tom", sex: "m", role: "Hàng xóm thân thiện", model: "male_adult_16", voice: "bm_fable", place: "park",
    persona: "Tom, 28, a friendly British guy who relaxes in Central Park. He knows the city: the supermarket and the hotel are on the east side of the park; the café, the restaurant and the clothes shop are on the north side; the clinic, the police station and the library are on the south side; the station and NovaTech are on the west side. Further out, Old Town with its market and museum is in the north, the beach and the pier are in the south, the airport and the cinema are in the east, and the school and the sports club are in the west.",
    goals: ["directions"],
    script: {
      start: { en: "Oh, hello! You look a little lost. Are you new here?", vi: "Ồ, chào bạn! Trông bạn như đang lạc. Bạn mới tới đây à?", choices: [
        c("Excuse me, how do I get to the supermarket?", "Xin lỗi, tới siêu thị đi thế nào ạ?", "way"),
        c("Yes, I just moved here.", "Vâng, mình vừa chuyển tới.", "moved"),
        c("Where supermarket?", "Siêu thị đâu?", "way", { tone: "ok", tip: "Câu thiếu động từ. Hãy nói “Where is the supermarket?” hoặc “How do I get to the supermarket?”" }),
      ] },
      moved: { en: "Welcome! I'm Tom. I've lived here all my life. Where are you from?", vi: "Chào mừng! Mình là Tom. Mình sống ở đây cả đời rồi. Bạn từ đâu tới?", choices: [
        c("I'm from Vietnam. Nice to meet you, Tom.", "Mình từ Việt Nam. Rất vui được gặp bạn, Tom.", "vietnam"),
        c("Vietnam. By the way, where's the supermarket?", "Việt Nam. Nhân tiện, siêu thị ở đâu vậy?", "way", { tip: "“By the way” dùng để chuyển sang chuyện khác một cách tự nhiên." }),
      ] },
      vietnam: { en: "Vietnam! I'd love to go one day. The food looks amazing. Do you need help finding anything?", vi: "Việt Nam! Mình rất muốn tới đó một ngày nào đó. Đồ ăn trông tuyệt quá. Bạn cần tìm chỗ nào không?", choices: [
        c("Yes, please. I'm looking for the supermarket.", "Có ạ. Mình đang tìm siêu thị.", "way"),
      ] },
      way: { en: "Sure. Walk to the east side of the park and cross the road. It's the big green sign, right next to the hotel.", vi: "Được chứ. Đi về phía đông công viên rồi băng qua đường. Bảng hiệu lớn màu xanh lá, ngay cạnh khách sạn.", choices: [
        c("East side, next to the hotel. Got it, thanks!", "Phía đông, cạnh khách sạn. Mình hiểu rồi, cảm ơn!", "welcome", { fx: [{ goal: "directions" }], tip: "Nhắc lại chỉ dẫn giúp bạn chắc chắn mình đã nghe đúng." }),
        c("Is it far from here?", "Chỗ đó có xa đây không?", "far"),
        c("Sorry, could you say that again more slowly?", "Xin lỗi, bạn nói lại chậm hơn được không?", "slow"),
      ] },
      slow: { en: "Of course. Go east. Cross the road. Look for a green sign. It's next to the hotel.", vi: "Tất nhiên. Đi về phía đông. Băng qua đường. Tìm bảng hiệu xanh lá. Nó cạnh khách sạn.", choices: [
        c("That's much clearer. Thank you!", "Rõ hơn nhiều rồi. Cảm ơn bạn!", "welcome", { fx: [{ goal: "directions" }] }),
      ] },
      far: { en: "Not at all. It's about a two-minute walk.", vi: "Không hề. Đi bộ khoảng hai phút thôi.", choices: [
        c("Great, thanks for your help.", "Tuyệt, cảm ơn bạn đã giúp.", "welcome", { fx: [{ goal: "directions" }] }),
      ] },
      welcome: { en: "You're welcome! See you around.", vi: "Không có gì! Hẹn gặp lại nhé." },
    },
  },
  {
    id: "grace", name: "Grace", sex: "f", role: "Thu ngân siêu thị", model: "female_adult_17", voice: "af_bella", place: "market",
    persona: "Grace, 31, a warm cashier at the Green Basket supermarket. She offers a bag, asks cash or card, and tells customers where things are.",
    sells: ["milk", "bread", "apples"], goals: ["groceries"],
    script: {
      start: { en: "Hello! Did you find everything you were looking for?", vi: "Xin chào! Bạn đã tìm được mọi thứ cần mua chưa?", choices: [
        c("Not yet. Where can I find the milk?", "Chưa ạ. Sữa ở chỗ nào vậy?", "milk"),
        c("I'm looking for some bread.", "Tôi đang tìm bánh mì.", "bread"),
        c("Do you have any fresh apples?", "Ở đây có táo tươi không?", "apples"),
      ] },
      milk: { en: "Milk is in aisle three, next to the eggs. Actually, I have one right here. Would you like it?", vi: "Sữa ở lối số ba, cạnh trứng. À, tôi có sẵn một hộp ngay đây. Bạn lấy không?", choices: [
        c("Yes, please. I'll take it.", "Vâng, tôi lấy hộp đó.", "more", { fx: [{ buy: "milk" }], tip: "“I'll take it” là câu chốt mua hàng." }),
        c("Is it fresh?", "Sữa có mới không?", "fresh"),
      ] },
      fresh: { en: "It came in this morning, so it's very fresh.", vi: "Hàng về sáng nay nên rất mới.", choices: [
        c("Then I'll take one.", "Vậy tôi lấy một hộp.", "more", { fx: [{ buy: "milk" }] }),
      ] },
      bread: { en: "We bake it here every morning. This loaf is three dollars.", vi: "Chúng tôi nướng tại đây mỗi sáng. Ổ này giá ba đô.", choices: [
        c("It smells great. I'll have one.", "Thơm quá. Cho tôi một ổ.", "more", { fx: [{ buy: "bread" }] }),
        c("That's a bit expensive for me.", "Với tôi thì hơi đắt.", "cheap", { tip: "“A bit” làm câu từ chối nhẹ nhàng hơn." }),
      ] },
      cheap: { en: "I understand. The milk is cheaper, and it's on special today.", vi: "Tôi hiểu mà. Sữa rẻ hơn, và hôm nay đang giảm giá.", choices: [
        c("Okay, I'll take the milk.", "Được, tôi lấy sữa.", "more", { fx: [{ buy: "milk" }] }),
        c("No thanks, maybe next time.", "Thôi ạ, để lần sau.", "bye"),
      ] },
      apples: { en: "We do. They're four dollars a bag. How many would you like?", vi: "Có chứ. Bốn đô một túi. Bạn lấy mấy túi?", choices: [
        c("Just one bag, please.", "Cho tôi một túi thôi.", "more", { fx: [{ buy: "apples" }] }),
      ] },
      more: { en: "Lovely. Anything else for you today?", vi: "Tuyệt. Hôm nay bạn cần thêm gì không?", choices: [
        c("No, that's everything. Can I pay by card?", "Không, vậy là đủ. Tôi trả bằng thẻ được không?", "bag"),
        c("Yes, a loaf of bread as well, please.", "Có, thêm một ổ bánh mì nữa.", "bag", { fx: [{ buy: "bread" }] }),
      ] },
      bag: { en: "Of course. Do you need a bag?", vi: "Tất nhiên. Bạn có cần túi không?", choices: [
        c("No, thanks. I brought my own.", "Không ạ, tôi có mang túi rồi.", "bye", { fx: [{ goal: "groceries" }] }),
        c("Yes, please, if it's not too much trouble.", "Vâng, nếu không phiền chị.", "bye", { fx: [{ goal: "groceries" }] }),
      ] },
      bye: { en: "All right. Have a great day, and see you next time!", vi: "Được rồi. Chúc một ngày tốt lành, hẹn gặp lại lần sau!" },
    },
  },
  {
    id: "olivia", name: "Olivia", sex: "f", role: "Lễ tân khách sạn", model: "business_female_04", voice: "bf_emma", place: "hotel",
    persona: "Olivia, 29, a polished British receptionist at the Parkside Hotel. She asks for a name, the number of nights, explains breakfast (seven to ten) and the Wi-Fi.",
    sells: ["room"], goals: ["checkin"],
    script: {
      start: { en: "Good to see you. Welcome to the Parkside Hotel. How may I help you?", vi: "Rất vui được đón bạn. Chào mừng tới Parkside Hotel. Tôi giúp gì được cho bạn?", choices: [
        c("I'd like to check in, please.", "Tôi muốn nhận phòng.", "booking"),
        c("Do you have any rooms available tonight?", "Tối nay còn phòng trống không?", "rooms"),
        c("I want room.", "Tôi muốn phòng.", "rooms", { tone: "ok", tip: "Nên nói “I'd like a room, please.” Danh từ đếm được số ít cần mạo từ “a”." }),
      ] },
      booking: { en: "Certainly. Could I have your name, please?", vi: "Vâng ạ. Cho tôi xin tên của bạn?", choices: [
        c("My name is {name}. I have a reservation.", "Tên tôi là {name}. Tôi đã đặt phòng.", "found"),
      ] },
      rooms: { en: "We do. A single room is thirty dollars a night, with breakfast included. How many nights will you be staying?", vi: "Còn ạ. Phòng đơn ba mươi đô một đêm, đã gồm bữa sáng. Bạn ở mấy đêm?", choices: [
        c("Just one night, please.", "Chỉ một đêm thôi.", "found"),
        c("Is breakfast really included?", "Thật sự đã gồm bữa sáng à?", "breakfast0"),
      ] },
      breakfast0: { en: "Yes, it is. It's served from seven to ten on the first floor.", vi: "Vâng. Bữa sáng phục vụ từ bảy đến mười giờ ở tầng một.", choices: [
        c("Perfect. One night, please.", "Tuyệt. Cho tôi một đêm.", "found"),
      ] },
      found: { en: "Thank you. You're in room two oh five, on the second floor. That will be thirty dollars.", vi: "Cảm ơn bạn. Phòng hai trăm lẻ năm, tầng hai. Tổng cộng ba mươi đô.", choices: [
        c("Here's my card.", "Thẻ của tôi đây.", "key", { fx: [{ buy: "room" }, { goal: "checkin" }] }),
        c("What time is check-out?", "Mấy giờ phải trả phòng?", "checkout"),
      ] },
      checkout: { en: "Check-out is at eleven, but we can keep your bags after that.", vi: "Trả phòng lúc mười một giờ, nhưng sau đó chúng tôi vẫn giữ hành lý giúp bạn.", choices: [
        c("That's very helpful. Here's my card.", "Tiện quá. Thẻ của tôi đây.", "key", { fx: [{ buy: "room" }, { goal: "checkin" }] }),
      ] },
      key: { en: "Lovely. Here is your key. The lift is on your left. Is there anything else I can do for you?", vi: "Tuyệt. Chìa khóa của bạn đây. Thang máy ở bên trái. Bạn còn cần gì nữa không?", choices: [
        c("What time is breakfast?", "Mấy giờ có bữa sáng?", "breakfast"),
        c("Could I have the Wi-Fi password, please?", "Cho tôi xin mật khẩu Wi-Fi được không?", "wifi"),
        c("No, that's all. Thank you.", "Không, vậy thôi. Cảm ơn chị.", "bye"),
      ] },
      breakfast: { en: "From seven to ten, every morning.", vi: "Từ bảy đến mười giờ, mỗi sáng.", choices: [c("Great, thank you so much.", "Tuyệt, cảm ơn chị nhiều.", "bye")] },
      wifi: { en: "It's written on the back of your key card.", vi: "Mật khẩu ghi ở mặt sau thẻ phòng của bạn.", choices: [c("Oh, I see it now. Thanks!", "À, tôi thấy rồi. Cảm ơn!", "bye")] },
      bye: { en: "Enjoy your stay with us.", vi: "Chúc bạn có kỳ nghỉ vui vẻ." },
    },
  },
  {
    id: "daniel", name: "Daniel", sex: "m", role: "Phục vụ nhà hàng", model: "business_male_06", voice: "am_michael", place: "restaurant",
    persona: "Daniel, 27, a polite American waiter at The Copper Pan. He seats guests, recommends dishes, asks how the steak should be cooked, checks if everything is fine, and brings the bill.",
    sells: ["steak", "salmon", "pasta"], goals: ["dinner"],
    script: {
      start: { en: "Welcome to The Copper Pan. Do you have a reservation?", vi: "Chào mừng tới The Copper Pan. Quý khách đã đặt bàn chưa?", choices: [
        c("No, I don't. A table for one, please.", "Chưa. Cho tôi bàn một người.", "menu"),
        c("No. Is there a table by the window?", "Chưa. Có bàn cạnh cửa sổ không?", "menu"),
      ] },
      menu: { en: "Right this way. Here's the menu. Are you ready to order, or do you need a minute?", vi: "Mời đi lối này. Thực đơn đây ạ. Quý khách gọi món luôn hay cần thêm chút thời gian?", choices: [
        c("What do you recommend?", "Anh gợi ý món nào?", "recommend"),
        c("I'll have the steak, please.", "Cho tôi món bít tết.", "steak"),
        c("Do you have anything without meat?", "Có món nào không có thịt không?", "veg"),
      ] },
      recommend: { en: "The grilled salmon is excellent tonight. It comes with vegetables and rice.", vi: "Cá hồi nướng tối nay rất ngon. Món này kèm rau và cơm.", choices: [
        c("That sounds delicious. I'll have that.", "Nghe ngon quá. Cho tôi món đó.", "served", { fx: [{ buy: "salmon" }] }),
        c("I'm not a big fan of fish. I'll have the steak.", "Tôi không thích cá lắm. Cho tôi bít tết.", "steak", { tip: "“I'm not a big fan of…” là cách nói không thích rất lịch sự." }),
      ] },
      veg: { en: "Yes, the mushroom pasta is vegetarian, and it's really good.", vi: "Có, mì Ý nấm là món chay, và rất ngon.", choices: [
        c("Perfect, I'll go for the pasta.", "Tuyệt, tôi chọn mì Ý.", "served", { fx: [{ buy: "pasta" }] }),
        c("Does it have any nuts in it?", "Trong đó có hạt không?", "nuts"),
      ] },
      nuts: { en: "No, there are no nuts in it. It's completely safe.", vi: "Không, món này không có hạt. Hoàn toàn yên tâm ạ.", choices: [
        c("Good. I'm allergic to nuts. The pasta, please.", "Tốt. Tôi bị dị ứng hạt. Cho tôi mì Ý.", "served", { fx: [{ buy: "pasta" }] }),
      ] },
      steak: { en: "Great choice. How would you like it cooked?", vi: "Lựa chọn tuyệt vời. Quý khách muốn bít tết chín tới mức nào?", choices: [
        c("Medium, please.", "Chín vừa nhé.", "served", { fx: [{ buy: "steak" }], tip: "Các mức chín: rare (tái), medium (vừa), well done (chín kỹ)." }),
        c("Well done, please.", "Chín kỹ nhé.", "served", { fx: [{ buy: "steak" }] }),
      ] },
      served: { en: "Here you are. Enjoy your meal! Is everything all right?", vi: "Món của quý khách đây. Chúc ngon miệng! Mọi thứ ổn chứ ạ?", choices: [
        c("It's delicious, thank you. Could I have the bill, please?", "Ngon lắm, cảm ơn. Cho tôi xin hóa đơn nhé?", "bill", { fx: [{ goal: "dinner" }] }),
        c("It's a little cold. Could you warm it up?", "Món hơi nguội. Anh hâm nóng giúp được không?", "cold"),
      ] },
      cold: { en: "I'm so sorry about that. I'll take it back to the kitchen right away.", vi: "Tôi thành thật xin lỗi. Tôi sẽ mang vào bếp ngay.", choices: [
        c("Thank you. And could I have the bill, please?", "Cảm ơn. Và cho tôi xin hóa đơn nhé?", "bill", { fx: [{ goal: "dinner" }] }),
      ] },
      bill: { en: "Of course. Thank you for coming. We hope to see you again soon!", vi: "Vâng ạ. Cảm ơn quý khách đã ghé. Hẹn sớm gặp lại!" },
    },
  },
  {
    id: "chloe", name: "Chloe", sex: "f", role: "Nhân viên tiệm quần áo", model: "female_adult_15", voice: "bf_isabella", place: "clothes",
    persona: "Chloe, 26, a fashionable British shop assistant at Thread & Co. She helps with sizes, colours and the fitting room, and gives honest opinions.",
    sells: ["jacket", "tshirt"], goals: ["jacket"],
    script: {
      start: { en: "Hiya! Can I help you find anything?", vi: "Chào bạn! Mình giúp bạn tìm gì không?", choices: [
        c("I'm just looking, thanks.", "Mình chỉ xem thôi, cảm ơn.", "looking", { tip: "Câu “I'm just looking” rất hay dùng khi chưa muốn được tư vấn." }),
        c("I'm looking for a warm jacket.", "Mình đang tìm áo khoác ấm.", "jacket"),
        c("How much is this T-shirt?", "Áo thun này bao nhiêu?", "tshirt"),
      ] },
      looking: { en: "No worries. The jackets are twenty percent off today, by the way.", vi: "Không sao. Nhân tiện, áo khoác hôm nay giảm hai mươi phần trăm.", choices: [
        c("Oh, really? Can I see one?", "Ồ, thật à? Cho mình xem một chiếc nhé?", "jacket"),
        c("Good to know. Thanks!", "Biết vậy tốt quá. Cảm ơn!", "bye"),
      ] },
      jacket: { en: "This navy one would really suit you. What size are you?", vi: "Chiếc xanh navy này sẽ rất hợp với bạn. Bạn mặc cỡ nào?", choices: [
        c("I'm a medium. Can I try it on?", "Mình mặc cỡ M. Mình thử được không?", "try"),
        c("I'm not sure. Could you help me?", "Mình không chắc. Bạn giúp mình được không?", "measure"),
        c("Do you have it in a different color?", "Có màu khác không?", "colour"),
      ] },
      colour: { en: "I'm afraid we only have navy left.", vi: "Tiếc là chỉ còn màu xanh navy thôi.", choices: [
        c("That's fine. Can I try it on?", "Không sao. Mình thử được không?", "try", { tip: "“I'm afraid…” ở câu trước nghĩa là “rất tiếc là…”, không phải “tôi sợ”." }),
      ] },
      measure: { en: "You look like a medium to me. Let's try that first.", vi: "Mình đoán bạn mặc cỡ M. Thử cỡ đó trước nhé.", choices: [
        c("Okay. Where is the fitting room?", "Được. Phòng thử đồ ở đâu?", "try"),
      ] },
      try: { en: "The fitting room is just over there. So, how does it fit?", vi: "Phòng thử đồ ngay đằng kia. Thế nào, có vừa không?", choices: [
        c("It fits perfectly. I'll take it!", "Vừa như in. Mình lấy nhé!", "paid", { fx: [{ buy: "jacket" }, { goal: "jacket" }] }),
        c("It's a bit tight. Do you have a larger one?", "Hơi chật. Có cỡ lớn hơn không?", "larger"),
      ] },
      larger: { en: "Here's a large. Much better, isn't it?", vi: "Cỡ L đây. Đẹp hơn hẳn nhỉ?", choices: [
        c("Yes, much better. I'll take this one.", "Ừ, đẹp hơn nhiều. Mình lấy cái này.", "paid", { fx: [{ buy: "jacket" }, { goal: "jacket" }] }),
      ] },
      tshirt: { en: "It's twelve dollars. It's very soft, and it comes in white.", vi: "Mười hai đô. Áo rất mềm, và có màu trắng.", choices: [
        c("I like it. I'll take one.", "Mình thích đấy. Lấy một cái nhé.", "paid", { fx: [{ buy: "tshirt" }, { goal: "jacket" }] }),
        c("Let me think about it.", "Để mình nghĩ thêm.", "bye"),
      ] },
      paid: { en: "Brilliant! Keep the receipt in case you want to return it.", vi: "Tuyệt vời! Nhớ giữ hóa đơn phòng khi muốn trả lại nhé.", choices: [
        c("Will do. Thanks for your help!", "Mình nhớ rồi. Cảm ơn bạn đã giúp!", "bye") ] },
      bye: { en: "Anytime. Take care!", vi: "Có gì đâu. Giữ gìn sức khỏe nhé!" },
    },
  },
  {
    id: "carter", name: "Ms. Carter", sex: "f", role: "Trưởng phòng nhân sự NovaTech", model: "business_female_02", voice: "af_sarah", place: "office",
    persona: "Ms. Carter, 42, the calm and professional American HR manager at NovaTech. She runs a short job interview: introduce yourself, strengths, a difficult situation, and any questions.",
    goals: ["interview"],
    script: {
      start: { en: "Good to meet you. I'm Ms. Carter. Please, have a seat. How are you today?", vi: "Rất vui được gặp bạn. Tôi là Carter. Mời ngồi. Hôm nay bạn thế nào?", choices: [
        c("I'm very well, thank you. Thank you for having me.", "Tôi rất khỏe, cảm ơn cô. Cảm ơn cô đã mời tôi.", "about"),
        c("I'm a little nervous, but excited.", "Tôi hơi hồi hộp nhưng rất háo hức.", "nervous"),
        c("Fine.", "Ổn.", "about", { tone: "ok", tip: "Trong phỏng vấn, trả lời một từ nghe lạnh nhạt. Hãy thêm lời cảm ơn." }),
      ] },
      nervous: { en: "That's perfectly normal. Take your time. So, tell me a little about yourself.", vi: "Điều đó hoàn toàn bình thường. Cứ thong thả. Nào, hãy giới thiệu đôi chút về bản thân.", choices: [
        c("My name is {name}. I'm from Vietnam, and I've studied technology for three years.", "Tôi là {name}. Tôi đến từ Việt Nam và đã học công nghệ được ba năm.", "strength", { tip: "“I've studied… for three years”: thì hiện tại hoàn thành cho việc kéo dài tới bây giờ." }),
      ] },
      about: { en: "So, tell me a little about yourself.", vi: "Nào, hãy giới thiệu đôi chút về bản thân.", choices: [
        c("My name is {name}. I'm from Vietnam, and I've studied technology for three years.", "Tôi là {name}. Tôi đến từ Việt Nam và đã học công nghệ được ba năm.", "strength"),
        c("I'm {name}. I enjoy solving problems and working with people.", "Tôi là {name}. Tôi thích giải quyết vấn đề và làm việc với mọi người.", "strength"),
      ] },
      strength: { en: "Interesting. What would you say is your greatest strength?", vi: "Thú vị đấy. Theo bạn, điểm mạnh lớn nhất của bạn là gì?", choices: [
        c("I work well under pressure, and I never miss a deadline.", "Tôi làm việc tốt dưới áp lực và không bao giờ trễ hạn.", "situation"),
        c("I'm good at explaining difficult ideas in a simple way.", "Tôi giỏi giải thích ý khó theo cách đơn giản.", "situation"),
        c("I am the best. Everything.", "Tôi giỏi nhất. Mọi thứ.", "example", { tone: "rude", tip: "Khoe chung chung thiếu thuyết phục. Hãy nêu một điểm mạnh cụ thể." }),
      ] },
      example: { en: "I see. Could you give me one specific example?", vi: "Tôi hiểu. Bạn cho tôi một ví dụ cụ thể được không?", choices: [
        c("Sure. Last year, I led a team of four and we finished two weeks early.", "Vâng. Năm ngoái tôi dẫn dắt nhóm bốn người và chúng tôi xong sớm hai tuần.", "situation") ] },
      situation: { en: "Good. Tell me about a time you made a mistake at work or school.", vi: "Tốt. Hãy kể về một lần bạn mắc lỗi ở chỗ làm hoặc trường học.", choices: [
        c("I once sent the wrong file to a client. I apologized right away and fixed it within an hour.", "Có lần tôi gửi nhầm tệp cho khách. Tôi xin lỗi ngay và sửa trong vòng một giờ.", "questions", { tip: "Nêu lỗi, rồi nêu cách bạn sửa. Đó là cấu trúc trả lời nhà tuyển dụng muốn nghe." }),
        c("I underestimated a project, so now I always plan extra time.", "Tôi từng đánh giá thấp một dự án, nên giờ tôi luôn chừa thêm thời gian.", "questions"),
      ] },
      questions: { en: "I appreciate your honesty. Do you have any questions for me?", vi: "Tôi đánh giá cao sự thành thật của bạn. Bạn có câu hỏi nào cho tôi không?", choices: [
        c("What does a typical day look like in this role?", "Một ngày làm việc điển hình ở vị trí này ra sao?", "typical", { fx: [{ goal: "interview" }] }),
        c("When can I expect to hear from you?", "Khi nào tôi có thể nhận được phản hồi?", "result", { fx: [{ goal: "interview" }] }),
      ] },
      typical: { en: "You would join a short team meeting each morning, and then work on your own projects.", vi: "Mỗi sáng bạn sẽ họp nhóm ngắn, rồi làm các dự án của mình.", choices: [
        c("That sounds like a great fit for me.", "Nghe rất hợp với tôi.", "result") ] },
      result: { en: "We were very impressed today. We'll call you by Friday. Thank you for coming in.", vi: "Hôm nay bạn gây ấn tượng rất tốt. Chúng tôi sẽ gọi trước thứ Sáu. Cảm ơn bạn đã tới.", choices: [
        c("Thank you for your time. Have a great day.", "Cảm ơn cô đã dành thời gian. Chúc cô một ngày tốt lành.", "end") ] },
    },
  },
  {
    id: "patel", name: "Dr. Patel", sex: "m", role: "Bác sĩ", model: "medical_male_01", voice: "bm_george", place: "clinic",
    persona: "Dr. Patel, 45, a gentle British doctor at City Clinic. In this role-play he asks about symptoms, how long they have lasted and allergies, and gives simple everyday advice such as rest, warm drinks and seeing a real doctor if it gets worse.",
    sells: ["medicine"], goals: ["doctor"],
    script: {
      start: { en: "Hello, come in. What seems to be the problem?", vi: "Xin chào, mời vào. Bạn thấy trong người thế nào?", choices: [
        c("I've had a sore throat since yesterday.", "Tôi bị đau họng từ hôm qua.", "long"),
        c("I have a terrible headache.", "Tôi đau đầu kinh khủng.", "long"),
        c("I sick.", "Tôi bệnh.", "long", { tone: "ok", tip: "Thiếu động từ “be”. Đúng là “I'm sick” hoặc “I don't feel well”." }),
      ] },
      long: { en: "I'm sorry to hear that. Do you have a fever or a cough?", vi: "Rất tiếc khi nghe vậy. Bạn có sốt hay ho không?", choices: [
        c("I have a slight fever, but no cough.", "Tôi sốt nhẹ nhưng không ho.", "allergy"),
        c("No fever, but I've been coughing at night.", "Không sốt, nhưng tôi ho về đêm.", "allergy"),
      ] },
      allergy: { en: "All right. Are you allergic to any medicine?", vi: "Được rồi. Bạn có dị ứng thuốc nào không?", choices: [
        c("Not that I know of.", "Theo tôi biết thì không.", "advice", { tip: "“Not that I know of” = theo tôi biết thì không. Rất tự nhiên!" }),
        c("Yes, I'm allergic to penicillin.", "Có, tôi dị ứng penicillin.", "advice2"),
      ] },
      advice2: { en: "Thank you for telling me. I'll give you something different.", vi: "Cảm ơn bạn đã cho biết. Tôi sẽ kê loại khác.", choices: [c("Thank you, doctor.", "Cảm ơn bác sĩ.", "advice")] },
      advice: { en: "It looks like a common cold. Get plenty of rest and drink warm water. I'll give you something for it.", vi: "Có vẻ là cảm lạnh thông thường. Hãy nghỉ ngơi nhiều và uống nước ấm. Tôi sẽ cho bạn thuốc.", choices: [
        c("How often should I take it?", "Tôi nên uống bao lâu một lần?", "often", { fx: [{ buy: "medicine" }] }),
        c("Should I stay home from work?", "Tôi có nên nghỉ làm ở nhà không?", "home"),
      ] },
      home: { en: "Yes, stay home for a day or two if you can.", vi: "Có, nếu được thì nghỉ một hai ngày.", choices: [
        c("Okay. And how often should I take the medicine?", "Vâng. Còn thuốc thì bao lâu uống một lần?", "often", { fx: [{ buy: "medicine" }] }) ] },
      often: { en: "Read the label and take it after meals. If you don't feel better in three days, come back and see me.", vi: "Hãy đọc nhãn và uống sau bữa ăn. Nếu ba ngày không đỡ thì quay lại gặp tôi.", choices: [
        c("After meals, and come back if it's not better. Thank you, doctor.", "Sau bữa ăn, và quay lại nếu không đỡ. Cảm ơn bác sĩ.", "bye", { fx: [{ goal: "doctor" }] }) ] },
      bye: { en: "Take care, and get well soon.", vi: "Giữ gìn sức khỏe, chóng khỏe nhé." },
    },
  },
  {
    id: "brooks", name: "Officer Brooks", sex: "m", role: "Cảnh sát", model: "police_male_01", voice: "am_fenrir", place: "police",
    persona: "Officer Brooks, 38, a patient American police officer at the front desk. He takes reports of lost things and asks for descriptions, time and place.",
    goals: ["wallet"],
    script: {
      start: { en: "Good day. How can I help you?", vi: "Xin chào. Tôi giúp gì được cho bạn?", choices: [
        c("I'd like to report a lost wallet.", "Tôi muốn báo mất ví.", "where"),
        c("Someone stole my wallet, I think.", "Hình như có người lấy trộm ví của tôi.", "stolen"),
      ] },
      stolen: { en: "Okay, stay calm. Did you see anyone take it?", vi: "Được rồi, bình tĩnh nhé. Bạn có thấy ai lấy không?", choices: [
        c("No, I didn't. Maybe I just dropped it.", "Không ạ. Có lẽ tôi chỉ làm rơi.", "where") ] },
      where: { en: "All right. Where did you last have it?", vi: "Được. Lần cuối bạn còn cầm ví là ở đâu?", choices: [
        c("I last had it at the café, about an hour ago.", "Lần cuối là ở quán cà phê, khoảng một tiếng trước.", "describe"),
        c("I was walking through the park.", "Lúc đó tôi đang đi qua công viên.", "describe", { tip: "Quá khứ tiếp diễn “I was walking” mô tả việc đang xảy ra lúc đó." }),
      ] },
      describe: { en: "Can you describe it for me?", vi: "Bạn mô tả nó cho tôi được không?", choices: [
        c("It's a small brown leather wallet with my ID inside.", "Ví da nhỏ màu nâu, bên trong có giấy tờ tùy thân.", "found", { fx: [{ goal: "wallet" }], tip: "Thứ tự tính từ: kích cỡ, màu sắc, chất liệu: small, brown, leather." }),
        c("It's black, and it has about twenty dollars in it.", "Ví màu đen, có khoảng hai mươi đô.", "check"),
      ] },
      check: { en: "Hmm, let me check. Is there anything special about it?", vi: "Hừm, để tôi kiểm tra. Ví có gì đặc biệt không?", choices: [
        c("Yes, there's a photo of my family inside.", "Có, bên trong có ảnh gia đình tôi.", "found", { fx: [{ goal: "wallet" }] }) ] },
      found: { en: "You're in luck! Somebody handed one in just like that. Is this yours?", vi: "Bạn may đấy! Có người vừa nộp một chiếc y như vậy. Cái này của bạn phải không?", choices: [
        c("Yes, that's mine! Thank you so much!", "Đúng rồi, của tôi! Cảm ơn anh rất nhiều!", "bye"),
        c("What a relief! I really appreciate it.", "Nhẹ cả người! Tôi thật sự rất biết ơn.", "bye"),
      ] },
      bye: { en: "Glad I could help. Keep it somewhere safe next time.", vi: "Rất vui vì giúp được bạn. Lần sau cất kỹ hơn nhé." },
    },
  },
  {
    id: "wilson", name: "Mr. Wilson", sex: "m", role: "Thủ thư", model: "male_adult_03", voice: "bm_lewis", place: "library",
    persona: "Mr. Wilson, 67, a soft-spoken British librarian who adores books and asks people what they like to read.",
    goals: ["library"],
    script: {
      start: { en: "Good day, young friend. Are you looking for something to read?", vi: "Chào bạn trẻ. Cháu đang tìm sách để đọc à?", choices: [
        c("Yes. I'd like to sign up for a library card.", "Vâng. Cháu muốn đăng ký thẻ thư viện.", "card"),
        c("Can you recommend an easy English book?", "Bác gợi ý một cuốn tiếng Anh dễ đọc được không?", "easy"),
      ] },
      easy: { en: "Certainly. Short detective stories are wonderful for learners. Do you have a library card?", vi: "Tất nhiên. Truyện trinh thám ngắn rất hợp với người học. Cháu có thẻ thư viện chưa?", choices: [
        c("Not yet. How do I get one?", "Chưa ạ. Làm thẻ thế nào ạ?", "card") ] },
      card: { en: "It's free. I only need your name and your address.", vi: "Miễn phí. Bác chỉ cần tên và địa chỉ của cháu.", choices: [
        c("I'm {name}, and I'm staying at the Parkside Hotel.", "Cháu là {name}, cháu đang ở Parkside Hotel.", "ready", { fx: [{ goal: "library" }] }),
        c("Free? That's wonderful! My name is {name}.", "Miễn phí ạ? Tuyệt quá! Cháu tên là {name}.", "ready", { fx: [{ goal: "library" }] }),
      ] },
      ready: { en: "Here is your card. You may borrow up to five books at a time.", vi: "Thẻ của cháu đây. Mỗi lần cháu mượn được tối đa năm cuốn.", choices: [
        c("How long can I keep them?", "Cháu giữ sách được bao lâu ạ?", "long"),
        c("What happens if I return them late?", "Nếu trả trễ thì sao ạ?", "late"),
      ] },
      long: { en: "Three weeks. If you need more time, just give us a call.", vi: "Ba tuần. Nếu cần thêm thời gian, cứ gọi cho thư viện.", choices: [c("Three weeks is plenty. Thank you!", "Ba tuần là đủ rồi ạ. Cảm ơn bác!", "bye")] },
      late: { en: "There's a small fine, but don't worry. We're not too strict.", vi: "Có khoản phạt nhỏ, nhưng đừng lo. Ở đây không khắt khe lắm.", choices: [c("I'll bring them back on time, I promise.", "Cháu hứa sẽ trả đúng hạn.", "bye")] },
      bye: { en: "Happy reading!", vi: "Chúc cháu đọc sách vui vẻ!" },
    },
  },
  {
    id: "rosa", name: "Rosa", sex: "f", role: "Nhân viên bán vé", model: "female_adult_14", voice: "af_kore", place: "station",
    persona: "Rosa, 35, an efficient ticket clerk at Central Station. The next train to Seaview leaves at ten fifteen from platform two and takes about forty minutes; a return ticket is nine dollars.",
    sells: ["ticket"], goals: ["ticket"],
    script: {
      start: { en: "Next, please! Where are you travelling to?", vi: "Người tiếp theo! Bạn đi đâu ạ?", choices: [
        c("A return ticket to Seaview, please.", "Cho tôi một vé khứ hồi đi Seaview.", "price"),
        c("When is the next train to Seaview?", "Chuyến tiếp theo đi Seaview lúc mấy giờ?", "when"),
      ] },
      when: { en: "The next one leaves at ten fifteen. Would you like a single or a return?", vi: "Chuyến kế tiếp chạy lúc mười giờ mười lăm. Bạn lấy vé một chiều hay khứ hồi?", choices: [
        c("A return, please.", "Vé khứ hồi nhé.", "price", { tip: "Anh–Anh: single / return. Anh–Mỹ: one-way / round-trip." }),
        c("What's the difference in price?", "Giá chênh nhau bao nhiêu?", "diff"),
      ] },
      diff: { en: "A single is six dollars, and a return is only nine.", vi: "Vé một chiều sáu đô, khứ hồi chỉ chín đô.", choices: [c("I'll take a return, then.", "Vậy tôi lấy vé khứ hồi.", "price")] },
      price: { en: "That's nine dollars, please.", vi: "Chín đô nhé.", choices: [
        c("Here you are. Which platform does it leave from?", "Đây ạ. Tàu chạy từ sân ga nào?", "platform", { fx: [{ buy: "ticket" }, { goal: "ticket" }] }) ] },
      platform: { en: "Platform two. It takes about forty minutes.", vi: "Sân ga số hai. Đi khoảng bốn mươi phút.", choices: [
        c("Platform two. Do I have to change trains?", "Sân ga số hai. Tôi có phải đổi tàu không?", "change"),
        c("Thanks for your help.", "Cảm ơn chị đã giúp.", "bye"),
      ] },
      change: { en: "No, it's direct. Just sit back and enjoy the view.", vi: "Không, tàu chạy thẳng. Cứ ngồi thư giãn ngắm cảnh thôi.", choices: [c("Wonderful. Thank you!", "Tuyệt vời. Cảm ơn chị!", "bye")] },
      bye: { en: "Have a safe trip!", vi: "Chúc bạn đi đường bình an!" },
    },
  },
  {
    id: "jamal", name: "Jamal", sex: "m", role: "Người giao hàng", model: "delivery_male_01", voice: "am_onyx", place: "taxi",
    persona: "Jamal, 25, an easygoing American delivery driver on his first day. He is lost and needs directions to the Parkside Hotel, which is on the east side of the park, next to the supermarket.",
    goals: ["jamal"],
    script: {
      start: { en: "Hey, sorry to bother you. It's my first day, and I'm totally lost. Do you know where the Parkside Hotel is?", vi: "Này, xin lỗi đã làm phiền. Hôm nay là ngày đầu đi làm mà mình lạc hoàn toàn. Bạn biết Parkside Hotel ở đâu không?", choices: [
        c("Yes, it's on the east side of the park.", "Có, nó ở phía đông công viên.", "next"),
        c("Yes, it's next to the police station.", "Có, nó cạnh đồn cảnh sát.", "wrong", { tone: "ok", tip: "Chưa đúng rồi. Mở bản đồ xem lại: khách sạn nằm cạnh siêu thị, phía đông công viên." }),
        c("Sorry, I'm not from around here.", "Xin lỗi, mình không phải người ở đây.", "bye0"),
      ] },
      wrong: { en: "Really? I just came from there, and I didn't see any hotel.", vi: "Thật à? Mình vừa từ đó tới mà có thấy khách sạn nào đâu.", choices: [
        c("Oh, my mistake. It's next to the supermarket.", "Ồ, mình nhầm. Nó cạnh siêu thị.", "next", { tip: "“My mistake” là cách nhận lỗi nhẹ nhàng." }) ] },
      next: { en: "Okay, cool. How do I get there from here?", vi: "Được, hay quá. Từ đây tới đó đi thế nào?", choices: [
        c("Go straight along the park, then cross the road. It's next to the supermarket.", "Đi thẳng dọc công viên rồi băng qua đường. Nó cạnh siêu thị.", "got", { fx: [{ goal: "jamal" }] }),
        c("Just follow me. I'll show you.", "Cứ đi theo mình. Mình chỉ cho.", "got", { fx: [{ goal: "jamal" }] }),
      ] },
      got: { en: "Along the park, cross the road, next to the supermarket. You're a lifesaver! Here, this is for you.", vi: "Dọc công viên, băng qua đường, cạnh siêu thị. Bạn cứu mình rồi! Đây, gửi bạn chút quà.", choices: [
        c("Oh, you don't have to. But thank you!", "Ồ, không cần đâu. Nhưng cảm ơn nhé!", "bye"),
        c("Good luck on your first day!", "Chúc ngày đầu đi làm may mắn!", "bye"),
      ] },
      bye: { en: "Thanks, man. Catch you later!", vi: "Cảm ơn bạn. Gặp lại sau nhé!" },
      bye0: { en: "No problem. I'll ask someone else.", vi: "Không sao. Mình hỏi người khác vậy." },
    },
  },
  {
    id: "frank", name: "Frank", sex: "m", role: "Tài xế taxi", model: "male_adult_13", voice: "am_eric", place: "taxi",
    persona: "Frank, 55, a chatty American taxi driver waiting at the taxi stand. Any ride in the city costs six dollars. He can drive anywhere: downtown, Old Town, the campus, the airport district and the beach.",
    sells: ["taxi"], goals: ["taxi"],
    script: {
      start: { en: "Hey there! Need a ride? Where to?", vi: "Chào cháu! Cần đi xe không? Đi đâu nào?", choices: [
        c("Could you take me to the hotel, please?", "Bác chở cháu tới khách sạn được không ạ?", "hotel"),
        c("To Central Station, please. I'm in a hurry.", "Cho cháu tới Nhà ga Trung tâm. Cháu đang vội.", "station"),
        c("How much is it to NovaTech?", "Tới NovaTech bao nhiêu tiền ạ?", "price"),
        c("Take me to the café, please.", "Cho cháu tới quán cà phê ạ.", "cafe"),
        c("I'd like to go somewhere outside downtown.", "Cháu muốn đi đâu đó ngoài trung tâm ạ.", "far"),
      ] },
      price: { en: "It's six dollars, anywhere in the city. Sound good?", vi: "Sáu đô, đi đâu trong thành phố cũng vậy. Được chứ?", choices: [
        c("That works for me. Let's go.", "Được ạ. Đi thôi.", "office", { tip: "“That works for me” = vậy là ổn với tôi." }),
        c("No, thanks. I'll walk.", "Thôi ạ. Cháu đi bộ.", "bye"),
      ] },
      far: { en: "Good idea! It's the same six dollars. The beach, the airport or Old Town?", vi: "Ý hay đấy! Vẫn sáu đô thôi. Bãi biển, sân bay hay phố cổ?", choices: [
        c("The beach, please. I want to see the sea.", "Bãi biển ạ. Cháu muốn ngắm biển.", "beach"),
        c("The airport, please. My flight leaves soon.", "Sân bay ạ. Chuyến bay của cháu sắp cất cánh.", "airport"),
        c("Old Town, please. I heard the market is great.", "Phố cổ ạ. Cháu nghe nói chợ ở đó hay lắm.", "oldtown"),
      ] },
      beach: { en: "Sunny Bay, coming up! Don't forget your sunscreen. Hop in!", vi: "Tới Sunny Bay ngay! Đừng quên kem chống nắng. Lên xe!", choices: [c("Thanks! Could you open the window, please?", "Cảm ơn bác! Bác mở cửa sổ giúp cháu nhé?", "end", { fx: [{ buy: "taxi" }, { goal: "taxi" }, { ride: "beach" }] })] },
      airport: { en: "The airport? We'll be there in no time. Hop in!", vi: "Sân bay hả? Loáng cái là tới. Lên xe!", choices: [c("Great. Please drop me off at the main entrance.", "Tuyệt. Bác cho cháu xuống ở cửa chính ạ.", "end", { fx: [{ buy: "taxi" }, { goal: "taxi" }, { ride: "airport" }], tip: "“Drop me off” = cho tôi xuống xe." })] },
      oldtown: { en: "Good taste! Say hi to Old Joe for me. Hop in!", vi: "Biết chọn đấy! Gửi lời chào ông Joe giúp bác. Lên xe!", choices: [c("I will. Thanks for the ride!", "Vâng ạ. Cảm ơn bác đã chở!", "end", { fx: [{ buy: "taxi" }, { goal: "taxi" }, { ride: "square" }] })] },
      hotel: { en: "The Parkside? Sure thing. Hop in and buckle up!", vi: "Parkside hả? Được luôn. Lên xe và thắt dây an toàn nào!", choices: [c("Thank you. Here's the fare. Keep the change.", "Cảm ơn bác. Tiền xe đây. Bác giữ tiền thừa nhé.", "end", { fx: [{ buy: "taxi" }, { goal: "taxi" }, { ride: "hotel" }] })] },
      station: { en: "No problem. I know a shortcut. Hop in!", vi: "Không thành vấn đề. Bác biết đường tắt. Lên xe!", choices: [c("Great. Could you drive carefully, please?", "Tuyệt. Bác lái cẩn thận giúp cháu nhé?", "end", { fx: [{ buy: "taxi" }, { goal: "taxi" }, { ride: "station" }] })] },
      office: { en: "NovaTech it is. Big day, huh? Hop in!", vi: "Tới NovaTech nhé. Ngày trọng đại hả? Lên xe!", choices: [c("Yes, I have an interview. Wish me luck!", "Vâng, cháu có buổi phỏng vấn. Chúc cháu may mắn đi ạ!", "end", { fx: [{ buy: "taxi" }, { goal: "taxi" }, { ride: "office" }] })] },
      cafe: { en: "Sunrise Coffee? Best latte in town. Hop in!", vi: "Sunrise Coffee hả? Latte ngon nhất thành phố. Lên xe!", choices: [c("That's what I heard! Thanks.", "Cháu cũng nghe vậy! Cảm ơn bác.", "end", { fx: [{ buy: "taxi" }, { goal: "taxi" }, { ride: "cafe" }] })] },
      bye: { en: "Suit yourself. Enjoy the walk!", vi: "Tùy cháu thôi. Đi bộ vui vẻ nhé!" },
    },
  },
];

export const NPCS: Npc[] = [...DOWNTOWN, ...DISTRICT_NPCS];
export const npc = (id: string) => NPCS.find((n) => n.id === id);
