import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CornerDownRight,
  Cpu,
  Database,
  Server,
  User,
  XCircle,
  Zap
} from 'lucide-react';

export default function FlowVisualizer({ flowState, isRunning }) {
  const { activeNodes = [], activeEdges = [], label, tone } = flowState || {};

  const getNodeClass = (nodeId) => {
    if (!activeNodes.includes(nodeId)) return 'flow-node';
    if (tone === 'success') return 'flow-node active-success';
    if (tone === 'error') return 'flow-node active-error';
    return 'flow-node active';
  };

  const getArrowClass = (edgeId) =>
    activeEdges.includes(edgeId) ? 'flow-arrow active' : 'flow-arrow';

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <Zap size={17} color="var(--primary)" />
            Luồng xử lý REST & gRPC
          </h2>
          <p className="card-subtitle">
            Client → Order API → Order Service → gRPC → Inventory Service → Inventory DB (Order DB độc lập)
          </p>
        </div>
        <span className={`badge ${isRunning ? 'badge-warning' : 'badge-neutral'}`}>
          {isRunning ? 'Đang xử lý...' : 'Sẵn sàng'}
        </span>
      </div>

      <div className="flow-diagram-box">
        <div className="flow-main-chain">
          <div className={getNodeClass('client')}>
            <User size={16} />
            <div className="flow-node-title">Client</div>
            <div className="flow-node-sub">REST</div>
          </div>

          <div className={getArrowClass('client->order-api')}>
            <span>REST</span>
            <ArrowRight size={14} />
          </div>

          <div className={getNodeClass('order-api')}>
            <Server size={16} />
            <div className="flow-node-title">Order API</div>
            <div className="flow-node-sub">Gateway</div>
          </div>

          <div className={getArrowClass('order-api->order-service')}>
            <span>JSON</span>
            <ArrowRight size={14} />
          </div>

          <div className={getNodeClass('order-service')}>
            <Cpu size={16} />
            <div className="flow-node-title">Order Service</div>
            <div className="flow-node-sub">Điều phối</div>
          </div>

          <div className={getArrowClass('order-service->grpc')}>
            <span>gRPC</span>
            <ArrowRight size={14} />
          </div>

          <div className={getNodeClass('grpc-channel')}>
            <Zap size={16} />
            <div className="flow-node-title">gRPC</div>
            <div className="flow-node-sub">Protobuf</div>
          </div>

          <div className={getArrowClass('grpc->inventory-service')}>
            <span>RPC</span>
            <ArrowRight size={14} />
          </div>

          <div className={getNodeClass('inventory-service')}>
            <Server size={16} />
            <div className="flow-node-title">Inventory Service</div>
            <div className="flow-node-sub">Tồn kho</div>
          </div>

          <div className={getArrowClass('inventory-service->inventory-db')}>
            <span>SQL</span>
            <ArrowRight size={14} />
          </div>

          <div className={getNodeClass('inventory-db')}>
            <Database size={16} />
            <div className="flow-node-title">Inventory DB</div>
            <div className="flow-node-sub">Tồn kho</div>
          </div>
        </div>

        <div className="flow-branch-row">
          <div className="flow-branch-connector">
            <div className={getArrowClass('order-service->order-db')} style={{ minWidth: 52 }}>
              <CornerDownRight size={16} />
              <span>SQL</span>
            </div>
            <div className={getNodeClass('order-db')} style={{ minWidth: 185 }}>
              <Database size={16} />
              <div className="flow-node-title">Order DB (Tách biệt)</div>
              <div className="flow-node-sub">Đơn hàng & trạng thái</div>
            </div>
          </div>
        </div>
      </div>

      <div
        className={`flow-status-banner ${
          tone === 'success' ? 'success' : tone === 'error' ? 'error' : ''
        }`}
      >
        {tone === 'success' && <CheckCircle2 size={16} color="var(--success)" />}
        {tone === 'error' && <XCircle size={16} color="var(--danger)" />}
        <span>{label}</span>
      </div>
    </div>
  );
}
