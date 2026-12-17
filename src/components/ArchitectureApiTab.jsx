import React, { useState } from 'react';
import { Check, Code2, Copy, GitBranch, Server } from 'lucide-react';
import { GRPC_PROTO_CODE, REST_API_SPECS } from '../data/mockData.js';

export default function ArchitectureApiTab() {
  const [sequenceCase, setSequenceCase] = useState('accepted');
  const [copied, setCopied] = useState(false);

  const handleCopyProto = async () => {
    try {
      await navigator.clipboard.writeText(GRPC_PROTO_CODE);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Bỏ qua nếu trình duyệt chặn clipboard
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* 1. Sơ đồ tuần tự POST /orders */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <GitBranch size={17} color="var(--accent)" />
              Sơ đồ tuần tự xử lý đơn hàng (POST /orders)
            </h2>
            <p className="card-subtitle">
              Phối hợp REST phía Client và gRPC nội bộ giữa Order Service & Inventory Service
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`btn btn-sm ${sequenceCase === 'accepted' ? 'btn-success' : ''}`}
              onClick={() => setSequenceCase('accepted')}
            >
              Đủ hàng (ACCEPTED)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${sequenceCase === 'rejected' ? 'btn-danger' : ''}`}
              onClick={() => setSequenceCase('rejected')}
            >
              Thiếu hàng (REJECTED)
            </button>
          </div>
        </div>

        <pre className="code-block">
          {sequenceCase === 'accepted'
            ? `Client         Order API       Order Service        Order DB       Inventory Service      Inventory DB
  |-- POST /orders ->|                |                |                   |                   |
  |                  |-- Forward ---->|                |                   |                   |
  |                  |                |-- PENDING ---->|                   |                   |
  |                  |                |-- gRPC CheckStock(productId, qty)->|-- SELECT qty ---->|
  |                  |                |<-- sufficient = true --------------|<-- qty >= req -----|
  |                  |                |-- gRPC ReserveStock / DeductStock->|-- UPDATE qty ---->|
  |                  |                |<-- RESERVED / DEDUCTED, ver+1 -----|                   |
  |                  |                |-- ACCEPTED --->|                   |                   |
  |<-- 201 Created --|<-- Order DTO --|                |                   |                   |`
            : `Client         Order API       Order Service        Order DB       Inventory Service      Inventory DB
  |-- POST /orders ->|                |                |                   |                   |
  |                  |-- Forward ---->|                |                   |                   |
  |                  |                |-- PENDING ---->|                   |                   |
  |                  |                |-- gRPC CheckStock(productId, qty)->|-- SELECT qty ---->|
  |                  |                |<-- OUT_OF_STOCK (available < req) -|<-- không ghi DB ---|
  |                  |                |-- REJECTED --->|                   |                   |
  |<-- 409 Conflict -|<-- Rejected ---|                |                   |                   |`}
        </pre>
      </section>

      {/* 2. Bảng đặc tả REST API */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Server size={17} color="var(--primary)" />
              Đặc tả REST API phía Client
            </h2>
            <p className="card-subtitle">3 endpoint tối thiểu: GET /products, POST /orders, GET /orders/{'{id}'}</p>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Endpoint</th>
                <th>Chức năng & Luồng xử lý</th>
                <th>Mã HTTP</th>
                <th>Ví dụ Payload</th>
              </tr>
            </thead>
            <tbody>
              {REST_API_SPECS.map((spec) => (
                <tr key={`${spec.method}-${spec.path}`}>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <span className={`badge ${spec.method === 'POST' ? 'badge-success' : 'badge-primary'}`}>
                      {spec.method}
                    </span>{' '}
                    <span className="mono" style={{ fontWeight: 700 }}>{spec.path}</span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{spec.summary}</div>
                    <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 3 }}>
                      {spec.flow}
                    </div>
                  </td>
                  <td className="mono" style={{ whiteSpace: 'nowrap' }}>{spec.responseStatus}</td>
                  <td style={{ minWidth: 320 }}>
                    <pre className="code-block" style={{ margin: 0 }}>{spec.sample}</pre>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Hợp đồng gRPC (.proto) */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Code2 size={17} color="var(--accent)" />
              Định nghĩa gRPC (inventory.proto)
            </h2>
            <p className="card-subtitle">Kiểm tra tồn kho, giữ/trừ tồn kho và hoàn trả giao dịch</p>
          </div>
          <button type="button" className="btn btn-sm btn-primary" onClick={handleCopyProto}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? 'Đã chép' : 'Copy .proto'}</span>
          </button>
        </div>

        <pre className="code-block" style={{ marginTop: 0 }}>{GRPC_PROTO_CODE}</pre>
      </section>
    </div>
  );
}
