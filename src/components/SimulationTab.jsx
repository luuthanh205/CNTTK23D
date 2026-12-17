import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Filter,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Terminal,
  Trash2,
  XCircle
} from 'lucide-react';
import FlowVisualizer from './FlowVisualizer.jsx';
import DatabasePanels from './DatabasePanels.jsx';
import { formatCurrencyVnd } from '../simulation/engine.js';

export default function SimulationTab({
  inventoryDb,
  orderDb,
  logs,
  flowState,
  isRunning,
  lastApiResult,
  highlightedOrderId,
  highlightedProductId,
  onCreateOrder,
  onGetOrderById,
  onGetProducts,
  onQuickRestock,
  onResetAll,
  onClearLogs
}) {
  const [customerName, setCustomerName] = useState('Lê Hoàng Nam');
  const [productId, setProductId] = useState('SP001');
  const [quantity, setQuantity] = useState(2);
  const [mode, setMode] = useState('reserve');
  const [lookupOrderId, setLookupOrderId] = useState('ORD-1001');
  const [logFilter, setLogFilter] = useState('ALL');
  const [expandedLogIds, setExpandedLogIds] = useState({});

  const stats = useMemo(() => {
    const totalAvailable = inventoryDb.reduce((sum, item) => sum + item.availableQty, 0);
    const totalReserved = inventoryDb.reduce((sum, item) => sum + item.reservedQty, 0);
    const acceptedCount = orderDb.filter((o) => o.orderStatus === 'ACCEPTED').length;
    const rejectedCount = orderDb.filter((o) => o.orderStatus === 'REJECTED').length;
    return { totalAvailable, totalReserved, acceptedCount, rejectedCount };
  }, [inventoryDb, orderDb]);

  const selectedProduct = useMemo(
    () => inventoryDb.find((p) => p.productId === productId) || inventoryDb[0],
    [inventoryDb, productId]
  );

  const filteredLogs = useMemo(
    () => (logFilter === 'ALL' ? logs : logs.filter((l) => l.protocol === logFilter)),
    [logs, logFilter]
  );

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    const res = await onCreateOrder({
      customerName,
      productId,
      quantity: Number(quantity),
      mode
    });
    if (res?.order?.orderId) setLookupOrderId(res.order.orderId);
  };

  const handleQuickScenario = async (sufficient) => {
    const target = sufficient
      ? inventoryDb.find((p) => p.availableQty >= 2) || inventoryDb[0]
      : inventoryDb.find((p) => p.productId === 'SP004') || inventoryDb[0];
    const qty = sufficient ? (target.availableQty >= 2 ? 2 : 1) : target.availableQty + 5;

    setProductId(target.productId);
    setQuantity(qty);
    const res = await onCreateOrder({
      customerName: sufficient ? 'Khách test đủ hàng' : 'Khách test thiếu hàng',
      productId: target.productId,
      quantity: qty,
      mode
    });
    if (res?.order?.orderId) setLookupOrderId(res.order.orderId);
  };

  const handleRetryFromOrder = (order) => {
    setCustomerName(order.customerName);
    setProductId(order.productId);
    const prod = inventoryDb.find((p) => p.productId === order.productId);
    setQuantity(prod && prod.availableQty > 0 ? Math.min(order.quantity, prod.availableQty) : 1);
  };

  const getProtocolBadge = (p) => (p === 'REST' ? 'badge-primary' : p === 'gRPC' ? 'badge-accent' : 'badge-neutral');
  const getStatusBadge = (s) => (s === 'SUCCESS' ? 'badge-success' : s === 'REJECTED' ? 'badge-danger' : 'badge-neutral');

  return (
    <div>
      {/* Thanh thống kê gọn */}
      <div className="stats-bar">
        <div className="stat-pill">
          <span className="stat-label">Sản phẩm (Inventory DB)</span>
          <span className="stat-value">{inventoryDb.length}</span>
        </div>
        <div className="stat-pill">
          <span className="stat-label">Khả dụng / Đang giữ</span>
          <span className="stat-value">
            {stats.totalAvailable} <span style={{ fontSize: '0.9rem', color: 'var(--accent)' }}>/ {stats.totalReserved}</span>
          </span>
        </div>
        <div className="stat-pill">
          <span className="stat-label">Đơn hàng (Order DB)</span>
          <span className="stat-value">{orderDb.length}</span>
        </div>
        <div className="stat-pill">
          <span className="stat-label">Chấp nhận / Từ chối</span>
          <span className="stat-value">
            <span style={{ color: 'var(--success)' }}>{stats.acceptedCount}</span>
            {' / '}
            <span style={{ color: 'var(--danger)' }}>{stats.rejectedCount}</span>
          </span>
        </div>
      </div>

      {/* Form Client API + Sơ đồ luồng */}
      <div className="sim-grid-top">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Send size={17} color="var(--primary)" />
                Client REST API
              </h2>
              <p className="card-subtitle">Tạo đơn, tra cứu đơn & xem tồn kho</p>
            </div>
          </div>

          <form onSubmit={handleSubmitOrder}>
            <div className="form-group">
              <label className="form-label" htmlFor="customer-input">Khách hàng</label>
              <input
                id="customer-input"
                type="text"
                className="form-control"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="product-select">Sản phẩm</label>
              <select
                id="product-select"
                className="form-control"
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
              >
                {inventoryDb.map((p) => (
                  <option key={p.productId} value={p.productId}>
                    {p.productId} — {p.name} (Tồn: {p.availableQty})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="qty-input">Số lượng</label>
                <input
                  id="qty-input"
                  type="number"
                  min={1}
                  max={999}
                  className="form-control"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="mode-select">gRPC Mode</label>
                <select
                  id="mode-select"
                  className="form-control"
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                >
                  <option value="reserve">Giữ tồn (Reserve)</option>
                  <option value="deduct">Trừ thẳng (Deduct)</option>
                </select>
              </div>
            </div>

            {selectedProduct && (
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 10, display: 'flex', justifyContent: 'space-between' }}>
                <span>Khả dụng: <strong>{selectedProduct.availableQty}</strong></span>
                <span>Tổng: <strong>{formatCurrencyVnd(selectedProduct.unitPrice * (Number(quantity) || 0))}</strong></span>
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={isRunning}>
              <PlusCircle size={15} />
              <span>POST /orders</span>
            </button>
          </form>

          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button
              type="button"
              className="btn btn-sm btn-success"
              style={{ flex: 1 }}
              disabled={isRunning}
              onClick={() => handleQuickScenario(true)}
            >
              Test đủ hàng
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              style={{ flex: 1 }}
              disabled={isRunning}
              onClick={() => handleQuickScenario(false)}
            >
              Test thiếu hàng
            </button>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '12px 0' }} />

          <div className="form-group" style={{ marginBottom: 8 }}>
            <label className="form-label" htmlFor="lookup-order-input">Tra cứu GET /orders/{'{id}'}</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                id="lookup-order-input"
                type="text"
                className="form-control mono"
                value={lookupOrderId}
                onChange={(e) => setLookupOrderId(e.target.value)}
              />
              <button
                type="button"
                className="btn"
                disabled={isRunning}
                onClick={() => onGetOrderById(lookupOrderId)}
              >
                <Search size={14} />
              </button>
            </div>
          </div>

          <button type="button" className="btn" style={{ width: '100%' }} disabled={isRunning} onClick={onGetProducts}>
            <RefreshCw size={14} />
            <span>GET /products</span>
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <FlowVisualizer flowState={flowState} isRunning={isRunning} />

          {/* Kết quả API gần nhất (gọn) */}
          <div className="card">
            <div className="card-header" style={{ marginBottom: 8 }}>
              <h3 className="card-title">
                {lastApiResult?.type === 'error' ? (
                  <XCircle size={17} color="var(--danger)" />
                ) : (
                  <CheckCircle2 size={17} color="var(--success)" />
                )}
                Phản hồi API gần nhất
              </h3>
              {lastApiResult?.httpStatus && (
                <span className={`badge ${lastApiResult.httpStatus < 300 ? 'badge-success' : 'badge-danger'}`}>
                  HTTP {lastApiResult.httpStatus}
                </span>
              )}
            </div>

            {!lastApiResult ? (
              <div style={{ fontSize: '0.83rem', color: 'var(--text-muted)' }}>
                Nhấn <strong>POST /orders</strong>, <strong>GET /orders/{'{id}'}</strong> hoặc <strong>GET /products</strong> để xem kết quả.
              </div>
            ) : (
              <div style={{ fontSize: '0.83rem' }}>
                <div style={{ fontWeight: 600, marginBottom: lastApiResult.order ? 6 : 0 }}>
                  {lastApiResult.summary}
                </div>
                {lastApiResult.order && (
                  <div style={{ color: 'var(--text-muted)' }}>
                    {lastApiResult.order.productName} (SL: {lastApiResult.order.quantity}) — {lastApiResult.order.reason}
                  </div>
                )}
                {lastApiResult.order?.orderStatus === 'REJECTED' && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-success"
                      onClick={() => onQuickRestock(lastApiResult.order.productId, 10)}
                    >
                      +10 tồn cho {lastApiResult.order.productId}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-accent"
                      onClick={() => handleRetryFromOrder(lastApiResult.order)}
                    >
                      Thử lại số lượng hợp lệ
                    </button>
                    <button type="button" className="btn btn-sm" onClick={onResetAll}>
                      <RotateCcw size={12} />
                      <span>Reset</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2 DB tách biệt */}
      <DatabasePanels
        orderDb={orderDb}
        inventoryDb={inventoryDb}
        highlightedOrderId={highlightedOrderId}
        highlightedProductId={highlightedProductId}
        onInspectOrder={(id) => {
          setLookupOrderId(id);
          onGetOrderById(id);
        }}
        onQuickRestock={onQuickRestock}
        onQuickRetryOrder={handleRetryFromOrder}
      />

      {/* Nhật ký REST & gRPC */}
      <section className="card" aria-label="Nhật ký REST và gRPC">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <Terminal size={17} color="var(--accent)" />
              Nhật ký REST, gRPC & Database
            </h3>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <Filter size={14} color="var(--text-muted)" />
            {['ALL', 'REST', 'gRPC', 'DB'].map((f) => (
              <button
                key={f}
                type="button"
                className={`btn btn-sm ${logFilter === f ? 'btn-primary' : ''}`}
                onClick={() => setLogFilter(f)}
              >
                {f === 'ALL' ? 'Tất cả' : f}
              </button>
            ))}
            <button type="button" className="btn btn-sm" onClick={onClearLogs} title="Xóa nhật ký">
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        <div className="log-list">
          {filteredLogs.length === 0 ? (
            <div style={{ padding: 14, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
              Chưa có nhật ký.
            </div>
          ) : (
            filteredLogs.map((log) => {
              const expanded = !!expandedLogIds[log.id];
              return (
                <div key={log.id} className="log-item">
                  <div className="log-head">
                    <div className="log-left">
                      <span className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-faint)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={12} />
                        {log.timestamp}
                      </span>
                      <span className={`badge ${getProtocolBadge(log.protocol)}`}>{log.protocol}</span>
                      <span className={`badge ${getStatusBadge(log.status)}`}>{log.status}</span>
                      <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                        {log.source} → {log.target}
                      </span>
                      <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--primary)' }}>
                        {log.action}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-faint)' }}>
                        {log.latencyMs}ms
                      </span>
                      {log.payload && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setExpandedLogIds((p) => ({ ...p, [log.id]: !p[log.id] }))}
                        >
                          {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                          <span>JSON</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="log-detail">{log.detail}</div>
                  {expanded && log.payload && (
                    <pre className="code-block">{JSON.stringify(log.payload, null, 2)}</pre>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
