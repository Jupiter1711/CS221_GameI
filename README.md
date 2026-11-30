# Games 1 · Trò chơi trên lớp

Trò chơi tương tác cho bài thuyết trình **CS221 · Games 1** (Nhóm 7). Chiếu lên máy chiếu, lớp chia 2 đội.

## Tải về

```bash
git clone https://github.com/Jupiter1711/CS221_GameI.git
cd CS221_GameI
```

Không dùng git thì bấm **Code → Download ZIP** trên trang repo rồi giải nén. Khi có bản mới, chạy `git pull` trong thư mục đó.

## Cách mở

Mở `index.html` bằng trình duyệt (Chrome hoặc Edge). Không cần cài gì, không cần mạng.
Trong VS Code: chuột phải `index.html` → *Reveal in File Explorer* → mở bằng trình duyệt, hoặc dùng extension *Live Server*.

Nhấn nút ⛶ ở góc phải trên để vào chế độ toàn màn hình. Bấm vào tên đội để đổi tên. Dùng nút + / − để chỉnh điểm thủ công. Điểm được lưu lại kể cả khi tải lại trang. Nút "Đặt lại" cần bấm 2 lần để xoá điểm.

## 5 vòng

| Vòng | Phần bài | Cách chơi | Điểm |
|---|---|---|---|
| 1 · Đối thủ bí ẩn | Overview | Máy bí mật chọn kiểu đối thủ (hợp tác / đối địch / ngẫu nhiên). Mỗi đội chọn giỏ 3 lượt, rồi đoán kiểu đối thủ. | Đoán đúng +2, tổng điểm ván cao hơn +1 |
| 2 · Halving game | Modeling | Đội vs Đội hoặc Đội vs Máy. Bảng bên phải hiện s, Player(s), Actions(s), Succ, IsEnd, Utility theo từng nước đi. | Thắng đội kia +2, thắng máy +3 |
| 3 · Đoán V_eval | Game evaluation | Cây có xác suất trên cạnh. Mỗi đội ghi V_eval, bấm "Lật đáp án" để xem giá trị lan từ lá lên gốc kèm lời giải. | Đúng tuyệt đối +2, gần nhất +1 |
| 4 · Expectimax | Expectimax | Đối thủ ngẫu nhiên đã biết xác suất. Mỗi đội chọn giỏ tốt nhất. | Đúng +1 |
| 5 · Minimax | Minimax | Đối thủ xấu nhất. Mỗi đội chọn giỏ an toàn nhất, sau đó bấm "Face off" để xem bảng 2×2 và chuỗi bất đẳng thức. | Đúng +1 |

Các vòng 3, 4, 5 có nút **Ví dụ slide** (đúng số liệu trên slide: V_eval = 0, V_exptmax = 5, V_minmax = 1, chuỗi −5 ≤ 1 ≤ 2 ≤ 5) và **Câu mới** (sinh đề ngẫu nhiên, được chọn sao cho đáp án expectimax, minimax và "giỏ có số lớn nhất" khác nhau để dễ bẫy).

Vòng 2 có ô **Gợi ý minimax**: đánh dấu nước thắng / nước thua, dùng làm cầu nối sang phần của Minh.

## Cấu trúc

- `index.html`: khung trang
- `style.css`: giao diện (trắng, xanh #4a90d9, đỏ #d9534f, navy #1f3a5f giống bộ slide)
- `app.js`: toàn bộ logic, không dùng thư viện ngoài
