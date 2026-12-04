# Bài thực hành 4 - BookGraphql

## 1. Bảng Phá thử (Ghi dự đoán trước, chạy sau - tối thiểu 4 dòng)

| STT | Tình huống / Truy vấn phá thử | Dự đoán trước khi chạy | Kết quả chạy thực tế | Giải thích |
|---|---|---|---|---|
| 1 | Yêu cầu trường không tồn tại (`price`) trong `books` | Server từ chối và báo lỗi không hỗ trợ trường `price` | Lỗi 400: `Truong khong ho tro: price. Cac truong ho tro: id, title, author, year, genre` | GraphQL kiểm tra schema/danh sách trường hợp lệ trước khi trả dữ liệu. |
| 2 | Gửi chuỗi `query` rỗng (`""`) hoặc thiếu từ khóa `books` | Server trả về lỗi cú pháp / truy vấn không hợp lệ (HTTP 400) | Lỗi 400: Truy vấn không hợp lệ | Server không phân tích được tên trường gốc cần truy vấn. |
| 3 | Chỉ yêu cầu duy nhất 1 trường (`id`) trong `books` | Server chỉ trả về danh sách chứa mỗi `id`, lược bỏ các trường còn lại | Thành công (HTTP 200), JSON chỉ có trường `id` của 5 cuốn sách | Tránh dư thừa dữ liệu (no over-fetching). |
| 4 | Tắt máy chủ API (`BookGraphql.Api`) rồi chạy `BookGraphql.Client` | Client không kết nối được cổng `5200` và văng ngoại lệ kết nối | Thông báo: `No connection could be made because the target machine actively refused it. (localhost:5200)` | Client bắt lỗi `HttpRequestException` an toàn, không bị crash đột ngột. |

## 2. PI 4.2: Viết tay 3 truy vấn A, B, C cho BookGraphql mở rộng
*(Giả sử hệ thống mở rộng thêm truy vấn lấy 1 cuốn sách theo `id`, lọc theo thể loại `genre` và thêm sách mới bằng `mutation`)*

- **Truy vấn A (Lấy chi tiết 1 cuốn sách theo ID):**
```graphql
query GetBookById {
  book(id: 1) {  
    id
    title
    author
    year
  }
}