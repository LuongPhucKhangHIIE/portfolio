# Portfolio — Phuc Khang

Bản thiết kế portfolio tĩnh, không cần cài thư viện hay build để sử dụng. Layout, CSS và tương tác nằm trong `index.html`; cảnh Three.js được đóng gói sẵn trong `assets/orbit-scene.js`. Không dùng ảnh nền, font từ mạng hoặc CDN.

## Xem trang

Mở `index.html` trong trình duyệt, hoặc chạy một static server tại thư mục này. Nút Download CV dùng bản PDF trong `assets/`.

## Trạng thái nội dung

- Conveyor Belt Buffet dùng thông tin đã được xác nhận. Đây là mục bố cục ban đầu, có thể thay bằng dự án khác nếu không muốn dùng dự án công ty trong portfolio.
- Freelance, Personal và Project IV–VI là năm vị trí trống có ghi rõ trạng thái, chưa phải sản phẩm đã được xác nhận. Thay tên, mô tả, số dev, thời gian và đóng góp thực tế trước khi gửi cho nhà tuyển dụng.
- Sáu hình trong khung video là đồ họa CSS mẫu, không phải ảnh chụp game.
- Bản hiện tại là bản thiết kế, chưa nên gửi ứng tuyển trước khi thay nội dung trống và bổ sung footage được phép chia sẻ.

## Thêm video chính thức

Trong cuối `index.html`, tìm `const PROJECTS`:

```js
const PROJECTS = {
  conveyor: { src: 'assets/conveyor.mp4', poster: '' },
  freelance: { src: 'https://www.youtube.com/watch?v=VIDEO_ID', poster: '' },
  personal: { src: 'assets/personal.mp4', poster: '' },
  'project-four': { src: '', poster: '' },
  'project-five': { src: '', poster: '' },
  'project-six': { src: '', poster: '' }
};
```

Dùng MP4/WebM tương đối hoặc URL YouTube. Với MP4, ưu tiên H.264/AAC để tương thích trình duyệt phổ biến. YouTube cần kết nối Internet và cho phép nhúng.

Nút **Try your video** chỉ dùng thử video từ máy hoặc URL trong phiên hiện tại; không tải video lên mạng, không lưu lựa chọn vào HTML. Tải lại trang sẽ khôi phục cấu hình `PROJECTS`.

## Sửa nội dung

Mỗi `<article class="project ...">` là một dự án. Giữ `data-project` và các khóa cấu hình khớp với nhau khi thay nội dung. Cập nhật `aria-label` của video và nút nếu đổi tên game.

Phần `<details>` dùng để bổ sung đóng góp, cấu trúc source và các lựa chọn kỹ thuật. Không đưa source công ty hoặc khách hàng lên nếu không được phép.

## Hiệu ứng và khả năng truy cập

- Hạt sao vẽ bằng Canvas, số lượng giới hạn, cập nhật theo nhịp màn hình và dừng khi ẩn tab.
- Quả cầu đầu trang dùng Three.js 0.180.0 / WebGL2: IcosahedronGeometry low-poly với flat shading, các cạnh tam giác, ánh sáng tím–cyan–hồng và khí quyển Fresnel nhẹ.
- Sáu vòng quỹ đạo là torus mesh 3D nghiêng ở sáu mặt phẳng; mỗi vòng có đúng một vệ tinh 3D, halo và nhấp nháy nhẹ theo thời gian.
- Các vật thể phía sau bị quả cầu che khuất theo depth buffer. Di chuyển con trỏ trên cảnh để đổi góc nhìn nhẹ.
- Cảnh dừng khi ra khỏi màn hình, ẩn tab, dùng Pause effects hoặc bật reduced motion. Trình duyệt không hỗ trợ WebGL2 sẽ giữ minh họa CSS dự phòng.
- Gradient, glow của UI và hover vẫn dùng CSS.
- Responsive cho điện thoại, máy tính bảng và desktop.
- Hỗ trợ bàn phím, focus, reduced motion và nút Pause effects.
- Video không tự phát và không tải toàn bộ MP4 khi mới mở trang.

## GitHub Pages

Đưa toàn bộ nội dung thư mục này (index.html và assets) lên thư mục gốc của repository GitHub Pages. Không cần Node, backend hay bước build. Thay CV PDF trong `assets` khi cập nhật CV. Bản hiện tại vẫn ghi portfolio được đính kèm riêng; đổi sang URL website khi portfolio hoàn thành và đã xuất bản.

Website này chưa được xuất bản. Không đặt video dung lượng lớn hoặc source riêng tư vào repository public.

## Chỉnh sửa cảnh Three.js

Source dễ đọc: `src/orbit-scene.js`. Thư viện Three.js 0.180.0 được lưu trong `src/vendor/three/`, có giấy phép MIT. File `assets/orbit-scene.js` đã bundle thành script thường để mở HTML trực tiếp bằng `file://` mà không gặp giới hạn ES modules. Giữ file này đi cùng HTML.

Sau khi chỉnh source, dùng Node.js và esbuild để bundle lại từ thư mục portfolio:

```sh
npx --yes esbuild@0.25.10 ./src/orbit-scene.js --bundle --format=iife --minify --legal-comments=eof --outfile=assets/orbit-scene.js
```

`orbitDefinitions` điều khiển bán kính, độ nghiêng, màu, tốc độ và góc bắt đầu của các quỹ đạo. `placeObjects()` điều khiển chuyển động và nhấp nháy. Không cần chạy lệnh này nếu chỉ thay video hoặc nội dung HTML.

## Sáu vệ tinh và chuyển cảnh sản phẩm

- Mọi hộp video có tỉ lệ 9:16, phù hợp footage 1080 × 1920. Video giữ nguyên nội dung, không crop.
- Thứ tự sáu article trong HTML tương ứng với thứ tự sáu vệ tinh. `projectTitles` trong `src/orbit-scene.js` chứa tên hiển thị trong popup. Cập nhật tên ở đây khi chọn xong sản phẩm.
- Hover hoặc focus bằng bàn phím lên một vệ tinh sẽ dừng chuyển động hành tinh và toàn bộ vệ tinh, hiện popup `Project I: Conveyor Belt Buffet` (I–VI). Rời hover/focus sẽ tiếp tục chuyển động.
- Bấm vệ tinh để cuộn tới mục tương ứng. Hàng nút dự án phụ bên dưới hành tinh đã được ẩn.
- Khi mục tiến vào vùng xem, hạt sáng bay nhanh từ quỹ đạo đến góc trên trái, lóe kèm vòng xung sáng, phủ toàn bộ bề mặt rồi fade-out đồng đều để lộ nội dung (tổng khoảng 0,78 giây).
- Khi mục nằm hoàn toàn dưới viewport, ẩn nội dung ngay và cho vệ tinh bay về trong khoảng 0,32 giây; không chạy ngược hiệu ứng che/mở nội dung. Nếu mục trở lại vùng xem giữa lúc hạt đang bay về, nó tiếp tục hành trình từ vị trí hiện tại.
- `src/project-journey.js` quản lý chuyển cảnh; `assets/journey.css` quản lý layout video dọc, popup và màn ánh sáng. Hạt bay là lớp glow theo tọa độ màn hình nối liền với vệ tinh 3D; mesh 3D tương ứng tạm ẩn khi rời quỹ đạo.
- Khi Pause effects hoặc reduced motion bật, các mục chuyển trạng thái tức thì để nội dung vẫn đọc được mà không có chuyển động.
- Chiều cao các mục luôn được giữ ổn định khi ẩn/mở; không làm trang nhảy vị trí.

Nếu hành tinh đã ở ngoài màn hình, hạt sáng đi qua mép trên viewport để đường bay vẫn nhìn rõ trên trang dài. Việc thu hồi vẫn trả đúng vệ tinh về quỹ đạo tương ứng.

## Hiệu ứng đã tinh chỉnh

- Popup rộng tối đa 340px, tên dự án 21px. Khung viền bung trong 240ms, chữ bắt đầu typing sau 250ms với khoảng 18ms/ký tự. Đổi vị trí lên/xuống tự động để tránh header che popup.
- Shader quỹ đạo giữ 70% đường tròn mảnh và tối; 30% gần vệ tinh sáng/dày hơn và taper liên tục. Khi vệ tinh rời quỹ đạo, vùng sáng đi theo cũng được tắt.
- `ARRIVAL_SECONDS` và `RETURN_SECONDS` trong `src/project-journey.js` điều chỉnh tốc độ.
- Lớp phủ sáng fade bằng opacity toàn bề mặt, không dùng mask khoét dần.

## Logo Mr Frog và bầu trời

- `assets/mrFrogLogo.png` giữ nguyên file gốc của chủ sở hữu. Logo trên header dùng CSS luminance mask và gradient tím nhạt–cyan, không sửa silhouette. Dữ liệu mask được nhúng trực tiếp trong HTML để hoạt động khi mở file trên máy. Favicon cũng dùng logo gốc.
- Các hạt sao chạy nhanh hơn bản ban đầu 1,5 lần, tốc độ tính theo thời gian để không phụ thuộc FPS.
- Sao băng xuất hiện ngẫu nhiên mỗi khoảng 2,4–4,65 giây, đi chéo từ trên trái xuống dưới phải, có đuôi gradient và glow; không dùng ảnh nền. Sao băng đầu tiên xuất hiện sau khoảng 1,1 giây.
- Pause effects, reduced motion và việc ẩn tab cũng dừng bầu trời/sao băng.

## Nhận diện Mr.Frog, sao băng mượt và trail vệ tinh

- Thanh điều hướng: `Mr.Frog`. Giới thiệu: “I'm Khang, also known as Mr.Frog.” Tên thật vẫn giữ ở phần About, liên hệ và CV.
- Bỏ giới hạn nền 30 FPS; Canvas được vẽ mỗi requestAnimationFrame theo nhịp màn hình. Chuyển động vẫn tính theo delta time, không chạy nhanh hơn trên màn hình tần số cao. FPS thực tế tùy thiết bị.
- Mỗi sao băng chọn một sắc riêng trong dải tím `#b392ff` đến cyan `#7adfea`; đuôi, lõi và glow dùng cùng sắc đó. Tần suất gấp đôi bản cũ.
- Mỗi vệ tinh có trail hạt 3D đi sau trên quỹ đạo, mờ và nhỏ dần về cuối. Hover/focus cũng dừng trail cùng vệ tinh.
- Lượt bay xuống nội dung và quay về có Canvas trail riêng bám theo đường cong thực, tối đa khoảng 200px và tự tan trong 0,22 giây. Pause effects xóa các trail đang tan để tránh vệt sáng bị giữ lại.


### Cuộn theo từng mục
Trang gồm 9 khung: giới thiệu, 6 sản phẩm, About và Contact. Lăn chuột chuyển từng khung; quán tính trackpad được chặn để tránh nhảy nhiều mục. Trên màn hình nhỏ hoặc khi mở ghi chú dài, cuộn để đọc hết khung hiện tại trước khi chuyển mục. Page Up/Page Down hỗ trợ chuyển khung; Home/End về đầu/cuối. Menu, vệ tinh và thao tác chạm vẫn dùng được. Mã điều hướng nằm tại `assets/section-pager.js`; kích thước khung nằm ở cuối `assets/journey.css`.


Phần giới thiệu dùng Mr.Frog / Unity Game Developer và kinh nghiệm 4+ năm. Lớp mở sản phẩm dùng tím–cyan tối gần nền, fade out toàn khung; giảm độ phóng to hạt sáng khi tới nơi và độ sáng vòng lan để tránh lóe trắng khi cuộn nhiều lần.
