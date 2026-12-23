import type { Hero, Item, Mission, Place } from "./types";

// All people come from Microsoft Rocketbox (MIT): public/game/people/<model>.glb

export const HEROES: Hero[] = [
  { id: "linh", name: "Linh", sex: "f", model: "female_adult_05", job: "Du học sinh", bio: "20 tuổi, từ Đà Nẵng. Vừa đáp xuống thành phố để học đại học và phải tự lo mọi thứ.", goalEn: "Settle in and make her first friends.", goalVi: "Ổn định cuộc sống và kết bạn mới.", cash: 60 },
  { id: "minh", name: "Minh", sex: "m", model: "male_adult_10", job: "Lập trình viên", bio: "26 tuổi, từ Hà Nội. Có buổi phỏng vấn ở công ty công nghệ NovaTech.", goalEn: "Get the job at NovaTech.", goalVi: "Nhận được việc ở NovaTech.", cash: 80 },
  { id: "mai", name: "Mai", sex: "f", model: "female_adult_08", job: "Khách du lịch", bio: "24 tuổi, từ Huế. Đi du lịch một mình lần đầu, thích cà phê và mua sắm.", goalEn: "Explore the city without a translator.", goalVi: "Khám phá thành phố mà không cần phiên dịch.", cash: 100 },
  { id: "nam", name: "Nam", sex: "m", model: "male_adult_17", job: "Đi làm thêm", bio: "19 tuổi, từ Cần Thơ. Túi rỗng, cần tìm việc bán thời gian ngay hôm nay.", goalEn: "Earn enough money to stay.", goalVi: "Kiếm đủ tiền để ở lại.", cash: 35 },
  { id: "huong", name: "Hương", sex: "f", model: "business_female_01", job: "Nhân viên kinh doanh", bio: "30 tuổi, từ Sài Gòn. Đi công tác, lịch kín từ sáng đến tối.", goalEn: "Handle a business trip in English.", goalVi: "Xử lý trọn chuyến công tác bằng tiếng Anh.", cash: 120 },
  { id: "khoa", name: "Khoa", sex: "m", model: "male_adult_01", job: "Học sinh giao lưu", bio: "18 tuổi, từ Nha Trang. Hay ngại nói, nhưng quyết tâm mở lời với mọi người.", goalEn: "Talk to a new person every day.", goalVi: "Mỗi ngày nói chuyện với một người mới.", cash: 50 },
];

export const PLACES: Place[] = [
  { id: "cafe", en: "Sunrise Coffee", vi: "Quán cà phê", color: "#b45309", icon: "☕" },
  { id: "restaurant", en: "The Copper Pan", vi: "Nhà hàng", color: "#b91c1c", icon: "🍽️" },
  { id: "clothes", en: "Thread & Co.", vi: "Tiệm quần áo", color: "#be185d", icon: "👕" },
  { id: "market", en: "Green Basket", vi: "Siêu thị", color: "#15803d", icon: "🛒" },
  { id: "hotel", en: "Parkside Hotel", vi: "Khách sạn", color: "#7c3aed", icon: "🏨" },
  { id: "clinic", en: "City Clinic", vi: "Phòng khám", color: "#0891b2", icon: "🩺" },
  { id: "police", en: "Police Station", vi: "Đồn cảnh sát", color: "#1d4ed8", icon: "👮" },
  { id: "library", en: "City Library", vi: "Thư viện", color: "#92400e", icon: "📚" },
  { id: "office", en: "NovaTech", vi: "Công ty NovaTech", color: "#334155", icon: "💼" },
  { id: "station", en: "Central Station", vi: "Nhà ga", color: "#c2410c", icon: "🚆" },
  { id: "park", en: "Central Park", vi: "Công viên", color: "#4d7c0f", icon: "🌳" },
  { id: "taxi", en: "Taxi Stand", vi: "Bến taxi", color: "#ca8a04", icon: "🚕" },
];

export const ITEMS: Item[] = [
  { id: "latte", en: "latte", vi: "cà phê sữa Ý (latte)", price: 4.5, energy: 30, icon: "☕" },
  { id: "cappuccino", en: "cappuccino", vi: "cà phê cappuccino", price: 4.5, energy: 30, icon: "☕" },
  { id: "americano", en: "americano", vi: "cà phê đen Americano", price: 3.5, energy: 30, icon: "☕" },
  { id: "croissant", en: "croissant", vi: "bánh sừng bò", price: 3, energy: 15, icon: "🥐" },
  { id: "steak", en: "steak with fries", vi: "bít tết và khoai tây chiên", price: 18, energy: 60, icon: "🥩" },
  { id: "salmon", en: "grilled salmon", vi: "cá hồi nướng", price: 16, energy: 55, icon: "🐟" },
  { id: "pasta", en: "mushroom pasta", vi: "mì Ý nấm", price: 13, energy: 50, icon: "🍝" },
  { id: "jacket", en: "navy jacket", vi: "áo khoác xanh navy", price: 25, icon: "🧥" },
  { id: "tshirt", en: "white T-shirt", vi: "áo thun trắng", price: 12, icon: "👕" },
  { id: "milk", en: "carton of milk", vi: "hộp sữa", price: 2.5, energy: 10, icon: "🥛" },
  { id: "bread", en: "loaf of bread", vi: "ổ bánh mì", price: 3, energy: 15, icon: "🍞" },
  { id: "apples", en: "bag of apples", vi: "túi táo", price: 4, energy: 20, icon: "🍎" },
  { id: "room", en: "hotel room for one night", vi: "phòng khách sạn một đêm", price: 30, energy: 100, icon: "🔑" },
  { id: "medicine", en: "medicine", vi: "thuốc", price: 8, energy: 25, icon: "💊" },
  { id: "ticket", en: "train ticket", vi: "vé tàu", price: 9, icon: "🎫" },
  { id: "taxi", en: "taxi ride", vi: "chuyến taxi", price: 6, icon: "🚕" },
];

export const item = (id: string) => ITEMS.find((i) => i.id === id);
export const place = (id: string) => PLACES.find((p) => p.id === id)!;

export const MISSIONS: Mission[] = [
  { id: "coffee", title: "Ly cà phê đầu tiên", desc: "Vào Sunrise Coffee, gọi một ly cà phê và thanh toán.", place: "cafe", npc: "emma", cash: 10, xp: 40, done: "The learner ordered a drink and agreed to pay for it.", phrases: [{ en: "Can I get a latte, please?", vi: "Cho mình một ly latte nhé?" }, { en: "Could I have it iced?", vi: "Cho mình uống đá được không?" }, { en: "To go, please.", vi: "Cho mình mang đi." }] },
  { id: "directions", title: "Hỏi đường", desc: "Tìm Tom trong công viên và hỏi đường tới siêu thị.", place: "park", npc: "tom", cash: 8, xp: 40, done: "The learner asked for directions and confirmed or thanked for them.", phrases: [{ en: "Excuse me, how do I get to the supermarket?", vi: "Xin lỗi, tới siêu thị đi thế nào ạ?" }, { en: "Is it far from here?", vi: "Chỗ đó có xa đây không?" }] },
  { id: "groceries", title: "Đi chợ", desc: "Mua đồ ở Green Basket và trả lời nhân viên thu ngân.", place: "market", npc: "grace", cash: 10, xp: 50, done: "The learner bought at least one grocery item.", phrases: [{ en: "Where can I find the milk?", vi: "Sữa ở chỗ nào ạ?" }, { en: "Can I pay by card?", vi: "Mình trả bằng thẻ được không?" }] },
  { id: "checkin", title: "Nhận phòng khách sạn", desc: "Nhận phòng ở Parkside Hotel và hỏi giờ ăn sáng.", place: "hotel", npc: "olivia", cash: 25, xp: 60, done: "The learner checked in to a room.", phrases: [{ en: "I'd like to check in, please.", vi: "Tôi muốn nhận phòng." }, { en: "What time is breakfast?", vi: "Mấy giờ có bữa sáng?" }] },
  { id: "shift", title: "Ca làm đầu tiên", desc: "Xin Emma cho làm một ca pha chế: nghe khách gọi món và làm đúng.", place: "cafe", npc: "emma", cash: 0, xp: 80, done: "Only completed by the barista mini game.", phrases: [{ en: "Are you hiring at the moment?", vi: "Quán mình có đang tuyển người không?" }, { en: "I can start right away.", vi: "Tôi có thể bắt đầu ngay." }] },
  { id: "dinner", title: "Bữa tối tử tế", desc: "Gọi món ở The Copper Pan và xin hóa đơn.", place: "restaurant", npc: "daniel", cash: 15, xp: 60, done: "The learner ordered a main course and asked for the bill.", phrases: [{ en: "A table for one, please.", vi: "Cho tôi bàn một người." }, { en: "What do you recommend?", vi: "Anh gợi ý món nào?" }, { en: "Could I have the bill, please?", vi: "Cho tôi xin hóa đơn." }] },
  { id: "jacket", title: "Mua đồ mới", desc: "Thử đồ và mua một món ở Thread & Co.", place: "clothes", npc: "chloe", cash: 15, xp: 60, done: "The learner tried on or asked about clothes and bought something.", phrases: [{ en: "Can I try this on?", vi: "Tôi thử cái này được không?" }, { en: "Do you have it in a smaller size?", vi: "Có cỡ nhỏ hơn không?" }] },
  { id: "interview", title: "Phỏng vấn ở NovaTech", desc: "Gặp cô Carter, giới thiệu bản thân và trả lời câu hỏi phỏng vấn.", place: "office", npc: "carter", cash: 50, xp: 100, done: "The learner introduced themselves, described a strength, and asked or answered a closing question.", phrases: [{ en: "Thank you for having me.", vi: "Cảm ơn cô đã mời tôi." }, { en: "I work well under pressure.", vi: "Tôi làm việc tốt dưới áp lực." }] },
  { id: "doctor", title: "Khám bệnh", desc: "Mô tả triệu chứng cho bác sĩ Patel và nhận thuốc.", place: "clinic", npc: "patel", cash: 12, xp: 60, done: "The learner described symptoms and received advice or medicine.", phrases: [{ en: "I've had a sore throat since yesterday.", vi: "Tôi bị đau họng từ hôm qua." }, { en: "How often should I take it?", vi: "Tôi nên uống bao lâu một lần?" }] },
  { id: "wallet", title: "Mất ví", desc: "Báo mất ví cho cảnh sát Brooks và mô tả chiếc ví.", place: "police", npc: "brooks", cash: 20, xp: 70, done: "The learner reported a lost wallet and described it.", phrases: [{ en: "I'd like to report a lost wallet.", vi: "Tôi muốn báo mất ví." }, { en: "I last had it at the café.", vi: "Lần cuối tôi còn cầm nó là ở quán cà phê." }] },
  { id: "jamal", title: "Giúp anh giao hàng", desc: "Jamal đang lạc đường gần bến taxi. Lần này tới lượt bạn chỉ đường.", place: "taxi", npc: "jamal", cash: 12, xp: 60, done: "The learner gave Jamal correct directions to the hotel.", phrases: [{ en: "Go straight and turn left.", vi: "Đi thẳng rồi rẽ trái." }, { en: "It's across from the park.", vi: "Nó ở đối diện công viên." }] },
  { id: "library", title: "Làm thẻ thư viện", desc: "Đăng ký thẻ với ông Wilson và mượn sách.", place: "library", npc: "wilson", cash: 5, xp: 50, done: "The learner signed up for a library card or borrowed a book.", phrases: [{ en: "I'd like to sign up for a library card.", vi: "Tôi muốn đăng ký thẻ thư viện." }, { en: "How long can I keep it?", vi: "Tôi giữ sách được bao lâu?" }] },
  { id: "ticket", title: "Mua vé tàu", desc: "Mua vé đi biển ở Central Station và hỏi sân ga.", place: "station", npc: "rosa", cash: 12, xp: 50, done: "The learner bought a train ticket.", phrases: [{ en: "A return ticket to Seaview, please.", vi: "Cho tôi một vé khứ hồi đi Seaview." }, { en: "Which platform does it leave from?", vi: "Tàu chạy từ sân ga nào?" }] },
  { id: "taxi", title: "Đi taxi", desc: "Nói cho bác tài Frank biết bạn muốn đi đâu.", place: "taxi", npc: "frank", cash: 8, xp: 40, done: "The learner told Frank a destination and took the ride.", phrases: [{ en: "Could you take me to the hotel?", vi: "Bác chở cháu tới khách sạn được không?" }, { en: "Keep the change.", vi: "Bác cứ giữ tiền thừa." }] },
];

/** Orders heard during the barista shift. Voices rotate so the learner hears several accents. */
export type Order = { voice: string; en: string; vi: string; drink: "latte" | "cappuccino" | "americano" | "tea"; size: "small" | "medium" | "large"; temp: "hot" | "iced"; extra: "none" | "sugar" | "oat milk" | "croissant" };
export const ORDERS: Order[] = [
  { voice: "am_michael", en: "Hi, can I get a large iced latte, please?", vi: "Chào bạn, cho mình một ly latte đá cỡ lớn nhé?", drink: "latte", size: "large", temp: "iced", extra: "none" },
  { voice: "bf_emma", en: "I'll have a small hot tea with sugar, please.", vi: "Cho tôi một trà nóng cỡ nhỏ có đường.", drink: "tea", size: "small", temp: "hot", extra: "sugar" },
  { voice: "bm_george", en: "Could I have a medium cappuccino with oat milk? Hot, please.", vi: "Cho tôi một cappuccino cỡ vừa với sữa yến mạch được không? Nóng nhé.", drink: "cappuccino", size: "medium", temp: "hot", extra: "oat milk" },
  { voice: "af_bella", en: "A medium iced americano, please. Nothing in it.", vi: "Một americano đá cỡ vừa. Không thêm gì cả.", drink: "americano", size: "medium", temp: "iced", extra: "none" },
  { voice: "am_fenrir", en: "Just a small hot americano and a croissant, thanks.", vi: "Chỉ một americano nóng cỡ nhỏ và một bánh sừng bò, cảm ơn.", drink: "americano", size: "small", temp: "hot", extra: "croissant" },
  { voice: "bf_isabella", en: "Can I get a large hot latte with oat milk, please?", vi: "Cho mình một latte nóng cỡ lớn với sữa yến mạch nhé?", drink: "latte", size: "large", temp: "hot", extra: "oat milk" },
  { voice: "am_puck", en: "I'd like a large iced tea with sugar, please.", vi: "Tôi muốn một trà đá cỡ lớn có đường.", drink: "tea", size: "large", temp: "iced", extra: "sugar" },
  { voice: "af_kore", en: "Hey, a small iced latte with sugar, please.", vi: "Chào, một latte đá cỡ nhỏ có đường nhé.", drink: "latte", size: "small", temp: "iced", extra: "sugar" },
  { voice: "bm_lewis", en: "Good day. A medium hot tea and a croissant, if you please.", vi: "Chào cháu. Cho ông một trà nóng cỡ vừa và một bánh sừng bò.", drink: "tea", size: "medium", temp: "hot", extra: "croissant" },
  { voice: "af_sarah", en: "I'm in a hurry. Can I get a large hot cappuccino? No sugar.", vi: "Tôi đang vội. Cho tôi một cappuccino nóng cỡ lớn? Không đường.", drink: "cappuccino", size: "large", temp: "hot", extra: "none" },
];

/** Greetings from people passing by. */
export const SMALL_TALK: { en: string; vi: string; replies: { en: string; vi: string; back: string; backVi: string }[] }[] = [
  { en: "Lovely weather today, isn't it?", vi: "Hôm nay thời tiết đẹp nhỉ?", replies: [{ en: "Yes, it's beautiful.", vi: "Vâng, đẹp thật.", back: "Enjoy the sunshine!", backVi: "Tận hưởng nắng đẹp nhé!" }, { en: "It is! Perfect for a walk.", vi: "Đúng vậy! Rất hợp để đi dạo.", back: "Exactly what I was thinking. Have a good one!", backVi: "Đúng điều tôi đang nghĩ. Chúc một ngày tốt lành!" }] },
  { en: "Hi there. How's it going?", vi: "Chào bạn. Dạo này sao rồi?", replies: [{ en: "Pretty good, thanks. And you?", vi: "Khá ổn, cảm ơn. Còn bạn?", back: "Can't complain. See you around!", backVi: "Cũng ổn cả. Hẹn gặp lại!" }, { en: "I'm a bit tired today.", vi: "Hôm nay mình hơi mệt.", back: "Oh, take it easy. Maybe grab a coffee.", backVi: "Ồ, nghỉ ngơi nhé. Hay làm ly cà phê đi." }] },
  { en: "Sorry, do you have the time?", vi: "Xin lỗi, bạn có biết mấy giờ rồi không?", replies: [{ en: "Sure, let me check my phone.", vi: "Có, để mình xem điện thoại.", back: "Thanks a lot. I'm running late!", backVi: "Cảm ơn nhiều. Tôi đang trễ giờ!" }, { en: "Sorry, I don't have a watch.", vi: "Xin lỗi, mình không có đồng hồ.", back: "No worries, thanks anyway.", backVi: "Không sao, dù sao cũng cảm ơn." }] },
  { en: "Is this seat taken? Oh, sorry, I thought you were sitting here.", vi: "Chỗ này có ai ngồi chưa? Ồ xin lỗi, tôi tưởng bạn đang ngồi đây.", replies: [{ en: "No problem at all.", vi: "Không sao đâu.", back: "Thanks. Have a nice day!", backVi: "Cảm ơn. Chúc một ngày tốt lành!" }, { en: "That's okay. Go ahead.", vi: "Không sao, bạn cứ ngồi đi.", back: "You're very kind.", backVi: "Bạn tử tế quá." }] },
];
export const DIDNT_CATCH = { en: "Sorry, I didn't quite catch that. Could you say it again?", vi: "Xin lỗi, tôi chưa nghe rõ. Bạn nói lại được không?" };
export const STREET_VOICES = { f: ["af_sarah", "bf_isabella", "af_kore"], m: ["am_michael", "bm_george", "am_fenrir"] } as const;
export const HERO_VOICES = { f: "af_aoede", m: "am_puck" } as const;
