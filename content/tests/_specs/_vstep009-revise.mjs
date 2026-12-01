import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const slug='qe-vstep-009', specs='content/tests/_specs', reviews='content/_reviews';
const exam=`content/tests/vstep/${slug}.json`, blind=`${reviews}/${slug}.blind.json`;
const old=JSON.parse(fs.readFileSync(exam,'utf8'));
const revision=JSON.parse(fs.readFileSync(blind,'utf8')).revision;
assert.equal(revision,'7c10d0fcebb9f16f65ac5436084d24c3c1143bfbd8f36b703f436253a17d8b57');
const archive=`${reviews}/_archive/${slug}/${revision}`;
const inputs=['short','dialogues','talks','reading1','reading2','reading3','reading4'].map(x=>`${specs}/_vstep009-${x}.txt`);
const distractors={
  25:['Responses received after two weeks may reflect imperfect recall.~Phản hồi sau hai tuần có thể chịu ảnh hưởng của trí nhớ không hoàn hảo.','Participants may interpret the next repair step differently.~Người tham gia có thể hiểu bước sửa tiếp theo khác nhau.','The survey may miss repairs completed before the event ended.~Khảo sát có thể bỏ sót việc sửa hoàn tất trước khi sự kiện kết thúc.'],
  27:['They are mainly useful for assessing how employees remembered dates.~Chúng chủ yếu hữu ích để đánh giá cách nhân viên nhớ ngày tháng.','Their detailed technical content makes further interviewing unnecessary.~Nội dung kỹ thuật chi tiết khiến việc phỏng vấn thêm không cần thiết.','Their main contribution was documenting informal workplace relationships.~Đóng góp chính là ghi lại quan hệ không chính thức tại nơi làm việc.'],
  32:['They made it possible to compare visitor numbers under different weather conditions.~Cho phép so sánh số khách trong các điều kiện thời tiết khác nhau.','They provided a direct record of how frequently visitors stepped off the path.~Cung cấp hồ sơ trực tiếp về tần suất khách bước khỏi lối đi.','They enabled the team to calculate wind speed from the changing sand height.~Cho phép nhóm tính tốc độ gió từ độ cao cát thay đổi.'],
  35:['They favour expanding the passing points first and evaluating the entire path afterwards.~Họ ưu tiên mở rộng các điểm tránh nhau trước rồi đánh giá toàn tuyến sau.','They prefer changing the monitoring schedule before altering the path.~Họ muốn đổi lịch theo dõi trước khi thay đổi lối đi.','They favour relying on entrance counts to select where construction should occur.~Họ ưu tiên dựa vào số lượt vào để chọn nơi xây dựng.'],
  67:['It could cause the original wording to be mistaken for a modern place name.~Có thể khiến cách ghi nguyên văn bị nhầm với địa danh hiện đại.','It could make genuine differences in collecting activity appear to be changes in plant distribution.~Có thể khiến khác biệt thực về hoạt động thu mẫu trông như thay đổi phân bố cây.','It could require staff to standardise the dates recorded by earlier collectors.~Có thể buộc nhân viên chuẩn hóa ngày do người thu mẫu trước ghi lại.'],
  70:['The catalogue retained the collector’s wording but omitted both proposed locations.~Danh mục giữ lời nguyên văn nhưng bỏ cả hai địa điểm đề xuất.','The volunteers’ preferred location was entered with a general uncertainty warning.~Địa điểm tình nguyện viên ưu tiên được nhập kèm cảnh báo bất định chung.','One location was entered provisionally until the volunteers finished reviewing the maps.~Một địa điểm được nhập tạm đến khi tình nguyện viên xem xong bản đồ.'],
  74:['It shifted demand towards sheets that had already been examined most frequently.~Nhu cầu chuyển sang các tờ đã được kiểm tra thường xuyên nhất.','It allowed researchers to complete the detailed measurements from photographs alone.~Cho phép nhà nghiên cứu hoàn tất các phép đo chi tiết chỉ từ ảnh.','It prompted the archive to redirect conservation funding exclusively to photography.~Khiến kho chuyển kinh phí bảo tồn hoàn toàn sang chụp ảnh.'],
  75:['The main value of digitisation lies in making the greatest possible number of records searchable.~Giá trị chính của số hóa là làm số hồ sơ lớn nhất có thể tìm kiếm được.','A catalogue should resolve interpretive disagreements before sharing historical evidence.~Danh mục nên giải quyết bất đồng diễn giải trước khi chia sẻ bằng chứng lịch sử.','The quality of a digital catalogue depends chiefly on the technical resolution of its photographs.~Chất lượng danh mục số chủ yếu phụ thuộc độ phân giải kỹ thuật của ảnh.']
};
const originalInputs=new Map(inputs.map(p=>[p,fs.readFileSync(p,'utf8')]));
const updated=new Map();let n=0;
for(const [p,raw] of originalInputs){
  let data=raw.replace('I\'d like twelve of the small fruit pies for tomorrow.','I\'d like twelve of the small fruit pies for tomorrow morning, before eleven.').replace('Tôi muốn mười hai bánh trái cây nhỏ cho ngày mai.','Tôi muốn mười hai bánh trái cây nhỏ cho sáng mai, trước mười một giờ.');
  data=data.split(/\r?\n/).map(line=>{
    if(!line||line.startsWith('@')||/^[EV]:/.test(line))return line;
    n++;const fields=line.split('|');assert.equal(fields.length,7);
    if(n===42)fields[0]='What obstacle prevented bus passengers from the neighbouring hamlet from using the stop near the school?~Trở ngại nào khiến khách xe buýt từ xóm bên cạnh không thể sử dụng điểm dừng gần trường?';
    if(distractors[n])fields.splice(2,3,...distractors[n]);
    return fields.join('|');
  }).join('\n');
  updated.set(p,data);
}
assert.equal(n,75);
const outputs=[exam,`${specs}/${slug}.json`,`${specs}/${slug}.manifest.json`,blind];
const oldReviews=fs.readdirSync(reviews).filter(f=>f.startsWith(slug+'.')&&f.endsWith('.json')).map(f=>`${reviews}/${f}`);
const all=[...new Set([...outputs,...oldReviews])];
fs.mkdirSync(archive,{recursive:true});
const oldFiles=new Map(all.map(p=>[p,fs.readFileSync(p)]));
for(const [p,data] of oldFiles){
  const dest=path.join(archive,p===`${specs}/${slug}.json`?`${slug}.spec.json`:path.basename(p));
  if(fs.existsSync(dest))assert.deepEqual(fs.readFileSync(dest),data);else fs.writeFileSync(dest,data,{flag:'wx'});
}
try{
  for(const [p,data] of updated)if(data!==originalInputs.get(p))fs.writeFileSync(p,data,'utf8');
  for(const p of all)fs.unlinkSync(p);
  const result=spawnSync(process.execPath,[`${specs}/_vstep009-build.mjs`],{encoding:'utf8'});
  console.log(result.stdout);console.error(result.stderr);assert.equal(result.status,0);
  const current=JSON.parse(fs.readFileSync(exam,'utf8'));
  assert.deepEqual(current.groups.flatMap(g=>g.questions.map(q=>q.correct_answer)),old.groups.flatMap(g=>g.questions.map(q=>q.correct_answer)));
  assert.notEqual(JSON.parse(fs.readFileSync(blind,'utf8')).revision,revision);
}catch(err){
  for(const [p,data] of originalInputs)fs.writeFileSync(p,data,'utf8');
  for(const [p,data] of oldFiles)fs.writeFileSync(p,data);
  throw err;
}
