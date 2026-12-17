import React from 'react';
import { Database, Plus, Search } from 'lucide-react';
import { formatCurrencyVnd } from '../simulation/engine.js';

export default function DatabasePanels({
  orderDb,
  inventoryDb,
  highlightedOrderId,
  highlightedProductId,
  onInspectOrder,
  onQuickRestock,
  onQuickRetryOrder
}) {
  return (
    <div className="db-split-grid">
      {/* Order DB */}
      <section className="card" aria-label="Order DB">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <Database size={17} color="var(--primary)" />
              Order DB
            </h3>
            <p className="card-subtitle">Lưu trữ đơn hàng & trạng thái (chỉ Order Service truy cập)</p>
          </div>
          <span className="badge badge-primary">{orderDb.length} đơn</span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Sản phẩm</th>
                <th>SL</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {orderDb.map((order) => {
                const isAccepted = order.orderStatus === 'ACCEPTED';
                return (
                  <tr
                    key={order.orderId}
                    className={highlightedOrderId === order.orderId ? 'row-highlight' : ''}
                  >
                    <td>
                      <div className="mono" style={{ fontWeight: 700 }}>{order.orderId}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {order.customerName}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{order.productName}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {formatCurrencyVnd(order.totalAmount)}
                      </div>
                    </td>
                    <td className="mono"><strong>{order.quantity}</strong></td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'flex-start' }}>
                        <span className={`badge ${isAccepted ? 'badge-success' : 'badge-danger'}`}>
                          {order.orderStatus}
                        </span>
                        <span
                          className={`badge ${
                            order.stockStatus === 'OUT_OF_STOCK' ? 'badge-warning' : 'badge-accent'
                          }`}
                        >
                          {order.stockStatus}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => onInspectOrder(order.orderId)}
                          title={`GET /orders/${order.orderId}`}
                        >
                          <Search size={12} />
                        </button>
                        {!isAccepted && (
                          <button
                            type="button"
                            className="btn btn-sm btn-accent"
                            onClick={() => onQuickRetryOrder(order)}
                          >
                            Thử lại
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Inventory DB */}
      <section className="card" aria-label="Inventory DB">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <Database size={17} color="var(--success)" />
              Inventory DB
            </h3>
            <p className="card-subtitle">Lưu trữ sản phẩm & tồn kho (chỉ Inventory Service truy cập)</p>
          </div>
          <span className="badge badge-success">{inventoryDb.length} sản phẩm</span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Mã</th>
                <th>Sản phẩm</th>
                <th>Khả dụng</th>
                <th>Đang giữ</th>
                <th>Ver</th>
                <th>Nhập</th>
              </tr>
            </thead>
            <tbody>
              {inventoryDb.map((item) => {
                const stockBadge =
                  item.availableQty === 0
                    ? 'badge-danger'
                    : item.availableQty <= 5
                    ? 'badge-warning'
                    : 'badge-success';

                return (
                  <tr
                    key={item.productId}
                    className={highlightedProductId === item.productId ? 'row-highlight' : ''}
                  >
                    <td className="mono" style={{ fontWeight: 700 }}>{item.productId}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{item.name}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {item.warehouse} • {formatCurrencyVnd(item.unitPrice)}
                      </div>
                    </td>
                    <td><span className={`badge ${stockBadge}`}>{item.availableQty}</span></td>
                    <td><span className="badge badge-accent">{item.reservedQty}</span></td>
                    <td className="mono" style={{ color: 'var(--text-muted)' }}>v{item.version}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm btn-success"
                        onClick={() => onQuickRestock(item.productId, 5)}
                        title="Nhập thêm +5 sản phẩm"
                      >
                        <Plus size={12} />
                        <span>5</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
