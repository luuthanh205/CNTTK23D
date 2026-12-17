import React, { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import SimulationTab from './components/SimulationTab.jsx';
import ReportTab from './components/ReportTab.jsx';
import ArchitectureApiTab from './components/ArchitectureApiTab.jsx';
import {
  INITIAL_INVENTORY_DB,
  INITIAL_LOGS,
  INITIAL_ORDER_DB
} from './data/mockData.js';
import {
  createLogEntry,
  runCreateOrderSimulation,
  runGetOrderByIdSimulation,
  runGetProductsSimulation
} from './simulation/engine.js';

const THEME_STORAGE_KEY = 'dt13_theme_mode';

export default function App() {
  const [activeTab, setActiveTab] = useState('simulation');
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) || 'dark';
    } catch {
      return 'dark';
    }
  });

  const [inventoryDb, setInventoryDb] = useState(() =>
    INITIAL_INVENTORY_DB.map((item) => ({ ...item }))
  );
  const [orderDb, setOrderDb] = useState(() =>
    INITIAL_ORDER_DB.map((item) => ({ ...item }))
  );
  const [logs, setLogs] = useState(() => [...INITIAL_LOGS]);
  const [isRunning, setIsRunning] = useState(false);
  const [flowState, setFlowState] = useState({
    activeNodes: [],
    activeEdges: [],
    label: 'Sẵn sàng mô phỏng luồng REST → Order Service → gRPC → Inventory Service',
    tone: 'info'
  });
  const [lastApiResult, setLastApiResult] = useState(null);
  const [highlightedOrderId, setHighlightedOrderId] = useState('');
  const [highlightedProductId, setHighlightedProductId] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
  }, [theme]);

  const appendLog = (entry) => {
    setLogs((prev) => [entry, ...prev].slice(0, 60));
  };

  const triggerHighlight = (orderId, productId) => {
    if (orderId) {
      setHighlightedOrderId(orderId);
      setTimeout(() => setHighlightedOrderId(''), 1700);
    }
    if (productId) {
      setHighlightedProductId(productId);
      setTimeout(() => setHighlightedProductId(''), 1700);
    }
  };

  const handleResetAll = () => {
    if (isRunning) return;
    setInventoryDb(INITIAL_INVENTORY_DB.map((item) => ({ ...item })));
    setOrderDb(INITIAL_ORDER_DB.map((item) => ({ ...item })));
    setLogs([
      createLogEntry({
        protocol: 'DB',
        source: 'System',
        target: 'Order DB & Inventory DB',
        action: 'RESET_DATA',
        status: 'INFO',
        latencyMs: 2,
        detail: 'Đã khôi phục dữ liệu mẫu ban đầu.'
      }),
      ...INITIAL_LOGS
    ]);
    setLastApiResult(null);
    setFlowState({
      activeNodes: [],
      activeEdges: [],
      label: 'Đã reset dữ liệu mẫu ban đầu.',
      tone: 'info'
    });
  };

  const handleCreateOrder = async ({ customerName, productId, quantity, mode }) => {
    if (isRunning) return null;
    setIsRunning(true);
    try {
      const result = await runCreateOrderSimulation({
        productId,
        quantity,
        customerName,
        mode,
        inventoryDb,
        orderDb,
        onStep: setFlowState,
        onLog: appendLog
      });

      setInventoryDb(result.nextInventoryDb);
      setOrderDb(result.nextOrderDb);

      if (result.accepted) {
        triggerHighlight(result.order.orderId, result.updatedProductId);
        setLastApiResult({
          type: 'success',
          httpStatus: result.httpStatus,
          summary: `Đơn ${result.order.orderId}: ${result.order.orderStatus} / ${result.order.stockStatus}`,
          order: result.order
        });
      } else if (result.order) {
        triggerHighlight(result.order.orderId, '');
        setLastApiResult({
          type: 'error',
          httpStatus: result.httpStatus,
          summary: `Đơn ${result.order.orderId}: ${result.order.orderStatus} / ${result.order.stockStatus}`,
          order: result.order
        });
      } else {
        setLastApiResult({
          type: 'error',
          httpStatus: result.httpStatus,
          summary: result.error
        });
      }

      return result;
    } finally {
      setIsRunning(false);
    }
  };

  const handleGetOrderById = async (orderId) => {
    if (isRunning) return null;
    setIsRunning(true);
    try {
      const result = await runGetOrderByIdSimulation({
        orderId,
        orderDb,
        onStep: setFlowState,
        onLog: appendLog
      });

      if (result.found) {
        triggerHighlight(result.order.orderId, '');
        setLastApiResult({
          type: 'success',
          httpStatus: 200,
          summary: `GET /orders/${result.order.orderId} → ${result.order.orderStatus} / ${result.order.stockStatus}`,
          order: result.order
        });
      } else {
        setLastApiResult({
          type: 'error',
          httpStatus: 404,
          summary: result.error
        });
      }

      return result;
    } finally {
      setIsRunning(false);
    }
  };

  const handleGetProducts = async () => {
    if (isRunning) return null;
    setIsRunning(true);
    try {
      const result = await runGetProductsSimulation({
        inventoryDb,
        onStep: setFlowState,
        onLog: appendLog
      });

      setLastApiResult({
        type: 'success',
        httpStatus: 200,
        summary: `GET /products → Đồng bộ ${result.items.length} sản phẩm từ Inventory DB`
      });

      return result;
    } finally {
      setIsRunning(false);
    }
  };

  const handleQuickRestock = (productId, delta) => {
    if (isRunning) return;
    const currentItem = inventoryDb.find((item) => item.productId === productId);
    if (!currentItem) return;

    const updatedItem = {
      ...currentItem,
      availableQty: currentItem.availableQty + delta,
      version: currentItem.version + 1
    };

    setInventoryDb((prev) =>
      prev.map((item) => (item.productId === productId ? updatedItem : item))
    );

    triggerHighlight('', productId);
    appendLog(
      createLogEntry({
        protocol: 'DB',
        source: 'Inventory Service',
        target: 'Inventory DB',
        action: `RESTOCK ${productId} (+${delta})`,
        status: 'SUCCESS',
        latencyMs: 3,
        detail: `Nhập thêm +${delta} cho ${updatedItem.name}. Khả dụng mới: ${updatedItem.availableQty} (v${updatedItem.version}).`,
        payload: { database: 'Inventory DB', updatedItem }
      })
    );
    setFlowState({
      activeNodes: ['inventory-service', 'inventory-db'],
      activeEdges: ['inventory-service->inventory-db'],
      label: `Đã nhập +${delta} cho ${productId} (khả dụng: ${updatedItem.availableQty})`,
      tone: 'success'
    });
  };

  return (
    <div className="app-shell">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onResetAll={handleResetAll}
      />

      <main className="container">
        {activeTab === 'simulation' && (
          <SimulationTab
            inventoryDb={inventoryDb}
            orderDb={orderDb}
            logs={logs}
            flowState={flowState}
            isRunning={isRunning}
            lastApiResult={lastApiResult}
            highlightedOrderId={highlightedOrderId}
            highlightedProductId={highlightedProductId}
            onCreateOrder={handleCreateOrder}
            onGetOrderById={handleGetOrderById}
            onGetProducts={handleGetProducts}
            onQuickRestock={handleQuickRestock}
            onResetAll={handleResetAll}
            onClearLogs={() => setLogs([])}
          />
        )}

        {activeTab === 'architecture' && <ArchitectureApiTab />}

        {activeTab === 'report' && <ReportTab />}
      </main>
    </div>
  );
}
