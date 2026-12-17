# Đề tài 13 — Hệ thống quản lý tồn kho đa dịch vụ

Ứng dụng web **React + Vite** mô phỏng kiến trúc đa dịch vụ giữa **Order Service** và **Inventory Service** giao tiếp qua **REST API** và **gRPC**, tách biệt dữ liệu theo mô hình **Database-per-Service** (`Order DB` và `Inventory DB`).

- **Sinh viên:** Lưu Văn Thành (`dtc245200351`)

## Tính năng chính
- **Mô phỏng tương tác:** Gọi `POST /orders`, `GET /orders/{id}`, `GET /products`; quan sát luồng chạy từng bước `Client -> Order API -> Order Service -> gRPC -> Inventory Service -> Inventory DB`, 2 CSDL độc lập và nhật ký REST/gRPC/DB theo thời gian thực.
- **Kiến trúc & Đặc tả API:** Sơ đồ tuần tự 2 kịch bản (`ACCEPTED` / `REJECTED`), bảng đặc tả REST API và hợp đồng `inventory.proto`.
- **Tóm tắt đề tài:** Tổng hợp mục tiêu, 8 chức năng cốt lõi, nguyên tắc tách dữ liệu và hướng phát triển.

## Chạy thử cục bộ
```bash
npm install
npm run dev
```

Build production:
```bash
npm run build
```
