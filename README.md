# Nhận diện và xác thực người dùng qua nhịp gõ phím bằng mạng nơ-ron

Đề tài môn Fundamentals of Deep Learning (giữa kỳ và cuối kỳ gộp một).
Sinh viên thực hiện: Trịnh Ngọc Nga.

## 1. Giới thiệu

Mỗi người có một nhịp gõ phím riêng: thời gian giữ phím và khoảng cách giữa các lần nhấn. Đề tài học các đặc trưng thời gian này để:

1. **Nhận diện** ai đang gõ trong nhóm người đã đăng ký.
2. **Xác thực**, tức từ chối người lạ giả mạo (cuối kỳ).

Giai đoạn giữa kỳ: mạng MLP **tự cài đặt hoàn toàn bằng numpy** (lan truyền thuận, lan truyền ngược, gradient checking, các kỹ thuật chương 2). Giai đoạn cuối kỳ: cùng bài toán, so sánh thêm nhiều mô hình và chạy ứng dụng thời gian thực.

## 2. Câu hỏi nghiên cứu

- **RQ1:** MLP có vượt baseline đơn giản (hồi quy logistic, k-NN) không?
- **RQ2:** Mô hình huấn luyện ở phiên 1 còn đúng ở phiên 2 (cách ít nhất một ngày) không? Cần bao nhiêu mẫu mỗi người?
- **RQ3:** Khi người lạ giả mạo, hệ thống từ chối tốt đến đâu (FAR, FRR, EER)? *(cuối kỳ)*

## 3. Cấu trúc thư mục

```
.
├── README.md
├── data_collection/             # công cụ thu dữ liệu (Google Apps Script)
│   ├── Code.gs                  # máy chủ: nhận mẫu và ghi vào Google Sheet
│   └── index.html               # giao diện gõ câu mẫu
├── midterm/
│   ├── giua_ky_keystroke_mlp.ipynb                       # notebook giữa kỳ
│   └── SYNTHETIC_keystroke_data_chi_de_chay_thu.csv      # dữ liệu GIẢ, chỉ để chạy thử code
├── data/                        # dữ liệu thật KHÔNG nằm trong zip, xem link ở mục 4
└── final/                       # cuối kỳ (mô hình bổ sung, ứng dụng thời gian thực)
```

## 4. Dữ liệu

- Dữ liệu thật: **[điền link Google Drive / Sheet tại đây]**. Tải về dạng CSV và đặt tên `keystroke_data.csv`.
- Câu mẫu cố định, 26 ký tự: `Toi hoc Deep Learning 2026`.
- Mỗi người gõ 50 mẫu mỗi phiên, hai phiên cách nhau ít nhất một ngày. Người tham gia được ẩn danh bằng mã (P01, P02, ...) và đã đồng ý cho dùng dữ liệu.
- Mỗi dòng là một mẫu gõ, gồm các cột:

| Cột | Ý nghĩa |
|---|---|
| `timestamp`, `sample_id` | thời điểm lưu và mã duy nhất của mẫu |
| `pid` | mã người tham gia |
| `session` | phiên 1 hoặc 2 |
| `keyboard` | `laptop` hoặc `external` (bàn phím rời) |
| `date`, `idx` | ngày gõ và số thứ tự mẫu |
| `d0, u0, ..., d25, u25` | thời điểm nhấn (`d`) và nhả (`u`) của 26 phím, tính bằng mili giây so với phím đầu tiên |

File `SYNTHETIC_...csv` là dữ liệu mô phỏng chỉ để kiểm tra code chạy được. **Không dùng nó để rút ra kết luận.**

## 5. Cài đặt môi trường

Python 3.10 trở lên. Trên Google Colab các thư viện dưới đây đã có sẵn.

```bash
pip install numpy pandas matplotlib scikit-learn jupyter
```

Scikit-learn chỉ dùng cho hai baseline (hồi quy logistic, k-NN). Mô hình MLP chính không dùng thư viện học sâu.

## 6. Cách chạy giữa kỳ

**Trên Colab:** mở `giua_ky_keystroke_mlp.ipynb`, tải file `keystroke_data.csv` lên (biểu tượng thư mục bên trái), chọn **Runtime > Run all**.

**Trên máy cá nhân:**

```bash
cd midterm
# đặt keystroke_data.csv cùng thư mục với notebook
# (muốn chạy thử: copy file SYNTHETIC_... thành keystroke_data.csv)
jupyter notebook giua_ky_keystroke_mlp.ipynb
```

Notebook thực hiện lần lượt: đọc và làm sạch dữ liệu, tính 76 đặc trưng, chia tập (train, dev từ phiên 1; test là phiên 2), baseline, MLP numpy, gradient checking, các thí nghiệm, chọn cấu hình bằng dev rồi đánh giá trên test, phân tích lỗi. Bảng kết quả thí nghiệm được lưu vào `ket_qua_thi_nghiem.csv`.

Để kết quả lặp lại được, các thí nghiệm chạy với seed 0, 1, 2 và báo cáo trung bình ± độ lệch chuẩn.

### Đặc trưng

Với 26 phím: 26 thời gian giữ phím, 25 khoảng nhấn đến nhấn, 25 khoảng nhả đến nhấn, tổng 76 đặc trưng, chuẩn hoá bằng trung bình và độ lệch chuẩn của tập train.

### Các thí nghiệm giữa kỳ

Độ sâu mạng (shallow và deep), khởi tạo trọng số (zeros, ngẫu nhiên nhỏ, He), regularization (L2, dropout), optimizer (gradient descent, momentum, Adam) kèm mini-batch.

## 7. Thu dữ liệu bằng Google Apps Script (nếu muốn tự thu lại)

1. Tạo một Google Sheet mới và copy ID của nó (đoạn giữa `/d/` và `/edit` trong địa chỉ).
2. Trong Sheet: **Tiện ích mở rộng > Apps Script**. Dán `data_collection/Code.gs` vào và thay giá trị `SHEET_ID`.
3. Thêm tệp HTML tên đúng là `index`, dán nội dung `data_collection/index.html`.
4. **Triển khai > Triển khai mới > Ứng dụng web**: thực thi dưới tên *Tôi*, quyền truy cập *Bất kỳ ai*.
5. Gửi link `/exec` cho người tham gia. Mỗi mẫu hợp lệ tự động lưu vào tab `data` của Sheet.

Mỗi lần sửa code cần tạo **phiên bản mới** ở mục Quản lý triển khai. Trang chỉ chạy đúng trên bàn phím máy tính, không dùng được với bàn phím ảo của điện thoại.

## 8. Kết quả

*(điền sau khi có dữ liệu thật)*

| Mô hình | Dev acc | Test acc (phiên 2) |
|---|---|---|
| Hồi quy logistic | | |
| k-NN (k=5) | | |
| MLP tự cài đặt (cấu hình tốt nhất theo dev) | | |

## 9. Cuối kỳ (kế hoạch)

- Mô hình bổ sung: MLP PyTorch, 1D-CNN, LSTM/GRU, autoencoder cho xác thực.
- Đánh giá xác thực người lạ bằng FAR, FRR, EER và đường ROC.
- Ứng dụng thời gian thực: người dùng gõ câu mẫu, hệ thống hiển thị danh tính dự đoán kèm xác suất và từ chối người lạ.

## 10. Giới hạn

- Số người tham gia ít (khoảng 8–12), kết quả là bằng chứng ban đầu, chưa khái quát cho nhiều người dùng.
- Chỉ dùng một câu mẫu cố định và bàn phím máy tính, chưa xét văn bản tự do hay bàn phím ảo.
- Nhịp gõ thay đổi theo mệt mỏi, tâm trạng và bàn phím, nên hệ thống chỉ phù hợp làm lớp xác thực bổ sung, không thay thế mật khẩu.

## 11. Quyền riêng tư

Dữ liệu chỉ gồm thời gian nhấn và nhả phím, không ghi nội dung nào khác. Người tham gia được ẩn danh bằng mã và đã đồng ý trước khi gõ. Dữ liệu nộp kèm chỉ chứa mã, không chứa tên thật.

## 12. Liên kết

- Dữ liệu: **[điền link]**
- Video thuyết trình: **[điền link]**
