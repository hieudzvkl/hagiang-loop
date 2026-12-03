HÀ GIANG 3N2Đ — Interactive 3D Cartography & Group Planner (v5)
===============================================================

HƯỚNG DẪN CHỦ NHÓM TỰ THÊM ẢNH & NHẠC NỀN (User chỉ được xem ảnh & nghe/tắt nhạc):

1. THÊM ẢNH ĐỊA ĐIỂM:
   - Đã tạo sẵn đầy đủ 33 thư mục con trong `assets/images/<mã-địa-điểm>/`
     (VD: t6-km0, t6-quanba, t6-lolo, t7-lungcu, t7-mapileng, t7-nhoque, cn-chophien...).
   - Bạn chỉ cần kéo thả ảnh (.jpg, .png, .webp) vào đúng thư mục địa điểm tương ứng.

2. THÊM NHẠC NỀN (.mp3):
   - Kéo thả các file nhạc (.mp3, .wav, .ogg, .m4a) vào thư mục `music/`.
   - Nên đặt tên có số thứ tự ở đầu (VD: 01-Ha-Giang.mp3, 02-Ma-Pi-Leng.mp3) để tự phát đúng thứ tự.

3. CẬP NHẬT DANH SÁCH (1 CLICK):
   - Chạy `scan_media.bat` (Windows) hoặc `python3 scan_media.py` (Mac/Linux).
   - File `js/media-config.js` sẽ tự động cập nhật danh sách ảnh & nhạc mới.
   - Mở `index.html` trên trình duyệt (hoặc deploy lên web) là xong!
