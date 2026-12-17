import React from 'react';
import { Printer } from 'lucide-react';
import { PROJECT_META } from '../data/mockData.js';

export default function ReportTab() {
  return (
    <div className="summary-container">
      <div className="card">
        <div className="card-header" style={{ marginBottom: 8 }}>
          <div>
            <h2 className="card-title">
              Đề tài {PROJECT_META.topicNumber} — {PROJECT_META.topicTitle}
            </h2>
            <p className="card-subtitle">
              Sinh viên: {PROJECT_META.studentName} ({PROJECT_META.studentId})
            </p>
          </div>
          <button type="button" className="btn btn-sm no-print" onClick={() => window.print()}>
            <Printer size={14} />
            <span>In tóm tắt</span>
          </button>
        </div>

        <p style={{ margin: '8px 0 0', fontSize: '0.88rem' }}>
          Hệ thống tách biệt dịch vụ đơn hàng (<strong>Order Service</strong>) và dịch vụ tồn kho (<strong>Inventory Service</strong>). Khi nhận đơn từ Client qua REST, Order Service gọi Inventory Service qua <strong>gRPC</strong> để kiểm tra và giữ/trừ tồn kho trước khi chốt trạng thái đơn hàng.
        </p>

        <pre className="code-block">{`Client -> Order API -> Order Service -> gRPC -> Inventory Service -> Inventory DB
                           |
                           +-> Order DB`}</pre>
      </div>

      <div className="db-split-grid" style={{ marginBottom: 0 }}>
        <section className="card">
          <h3 className="card-title">8 chức năng chính</h3>
          <ol className="summary-list">
            <li>Quản lý danh sách sản phẩm và số lượng tồn kho.</li>
            <li>Tạo đơn hàng từ client (<code>POST /orders</code>).</li>
            <li>Order Service gọi Inventory Service qua gRPC để kiểm tra tồn kho.</li>
            <li>Giữ hoặc trừ số lượng hàng khi đơn được chấp nhận (<code>ACCEPTED / RESERVED</code>).</li>
            <li>Từ chối đơn khi không đủ hàng (<code>REJECTED / OUT_OF_STOCK</code>).</li>
            <li>Tra cứu trạng thái đơn hàng (<code>GET /orders/{'{id}'}</code>).</li>
            <li>Tra cứu số lượng tồn kho hiện tại (<code>GET /products</code>).</li>
            <li>Tách dữ liệu đơn hàng và tồn kho theo từng service.</li>
          </ol>
        </section>

        <section className="card">
          <h3 className="card-title">Tách dữ liệu & Hướng phát triển</h3>
          <ul className="summary-list">
            <li>
              <strong>Database-per-Service:</strong> <code>Order DB</code> chỉ lưu đơn hàng; <code>Inventory DB</code> chỉ lưu sản phẩm & tồn kho, không truy vấn chéo giữa hai CSDL.
            </li>
            <li>
              <strong>Bảo toàn tồn kho:</strong> Khi <code>availableQty &lt; quantity</code>, Inventory DB không bị thay đổi; Order DB ghi nhận trạng thái từ chối.
            </li>
            <li>
              <strong>Mở rộng thực tế:</strong> Bổ sung <code>Idempotency-Key</code> chống gửi trùng đơn, Optimistic Locking qua <code>version</code> và Saga/Outbox khi có thêm thanh toán.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
