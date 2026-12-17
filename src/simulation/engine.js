export function formatTimeNow() {
  const now = new Date();
  return now.toLocaleTimeString('vi-VN', { hour12: false });
}

export function formatCurrencyVnd(amount) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND'
  }).format(amount);
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createLogEntry({
  protocol,
  source,
  target,
  action,
  status,
  latencyMs,
  detail,
  payload
}) {
  return {
    id: `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
    timestamp: formatTimeNow(),
    protocol,
    source,
    target,
    action,
    status,
    latencyMs,
    detail,
    payload
  };
}

/**
 * Mô phỏng GET /products
 * Luồng: Client -> Order API -> Order Service -> gRPC -> Inventory Service -> Inventory DB
 */
export async function runGetProductsSimulation({
  inventoryDb,
  stepDelay = 220,
  onStep,
  onLog
}) {
  const emitStep = async (activeNodes, activeEdges, label, tone = 'info') => {
    onStep?.({ activeNodes, activeEdges, label, tone });
    await sleep(stepDelay);
  };

  await emitStep(['client', 'order-api'], ['client->order-api'], 'Client gửi GET /products tới Order API');
  onLog?.(
    createLogEntry({
      protocol: 'REST',
      source: 'Client',
      target: 'Order API',
      action: 'GET /products',
      status: 'INFO',
      latencyMs: 5,
      detail: 'Yêu cầu lấy danh sách sản phẩm và số lượng tồn kho hiện tại.',
      payload: { method: 'GET', path: '/products' }
    })
  );

  await emitStep(['order-api', 'order-service'], ['order-api->order-service'], 'Order API chuyển tiếp yêu cầu tới Order Service');

  await emitStep(
    ['order-service', 'grpc-channel', 'inventory-service'],
    ['order-service->grpc', 'grpc->inventory-service'],
    'Order Service gọi gRPC ListProducts() tới Inventory Service'
  );
  onLog?.(
    createLogEntry({
      protocol: 'gRPC',
      source: 'Order Service',
      target: 'Inventory Service',
      action: 'ListProducts()',
      status: 'INFO',
      latencyMs: 7,
      detail: 'Gọi RPC ListProducts() để đồng bộ số lượng tồn mới nhất từ Inventory Service.',
      payload: { rpc: 'inventory.v1.InventoryGrpcService/ListProducts', request: {} }
    })
  );

  await emitStep(
    ['inventory-service', 'inventory-db'],
    ['inventory-service->inventory-db'],
    'Inventory Service truy vấn SELECT * FROM inventory_items trên Inventory DB'
  );
  onLog?.(
    createLogEntry({
      protocol: 'DB',
      source: 'Inventory Service',
      target: 'Inventory DB',
      action: 'SELECT inventory_items',
      status: 'SUCCESS',
      latencyMs: 4,
      detail: `Đọc thành công ${inventoryDb.length} bản ghi sản phẩm từ Inventory DB.`,
      payload: {
        database: 'Inventory DB',
        count: inventoryDb.length,
        items: inventoryDb.map((p) => ({
          productId: p.productId,
          availableQty: p.availableQty,
          reservedQty: p.reservedQty
        }))
      }
    })
  );

  await emitStep(['client', 'order-api'], ['client->order-api'], 'Order API trả về HTTP 200 OK danh sách sản phẩm & tồn kho', 'success');
  onLog?.(
    createLogEntry({
      protocol: 'REST',
      source: 'Order API',
      target: 'Client',
      action: '200 OK /products',
      status: 'SUCCESS',
      latencyMs: 16,
      detail: `Trả về ${inventoryDb.length} sản phẩm cùng số lượng khả dụng và đang giữ.`,
      payload: {
        httpStatus: 200,
        total: inventoryDb.length,
        items: inventoryDb
      }
    })
  );

  return {
    httpStatus: 200,
    endpoint: 'GET /products',
    items: inventoryDb
  };
}

/**
 * Mô phỏng GET /orders/{id}
 * Luồng: Client -> Order API -> Order Service -> Order DB (tách biệt, không đụng Inventory DB)
 */
export async function runGetOrderByIdSimulation({
  orderId,
  orderDb,
  stepDelay = 220,
  onStep,
  onLog
}) {
  const cleanId = (orderId || '').trim().toUpperCase();
  const emitStep = async (activeNodes, activeEdges, label, tone = 'info') => {
    onStep?.({ activeNodes, activeEdges, label, tone });
    await sleep(stepDelay);
  };

  await emitStep(['client', 'order-api'], ['client->order-api'], `Client gửi GET /orders/${cleanId || '?'} tới Order API`);
  onLog?.(
    createLogEntry({
      protocol: 'REST',
      source: 'Client',
      target: 'Order API',
      action: `GET /orders/${cleanId || '?'}`,
      status: 'INFO',
      latencyMs: 4,
      detail: `Tra cứu thông tin và trạng thái đơn hàng ${cleanId}.`,
      payload: { method: 'GET', path: `/orders/${cleanId}` }
    })
  );

  await emitStep(['order-api', 'order-service'], ['order-api->order-service'], 'Order API định tuyến tới Order Service');

  await emitStep(['order-service', 'order-db'], ['order-service->order-db'], `Order Service truy vấn Order DB độc lập (WHERE order_id = '${cleanId}')`);
  const found = orderDb.find((o) => o.orderId.toUpperCase() === cleanId);

  if (found) {
    onLog?.(
      createLogEntry({
        protocol: 'DB',
        source: 'Order Service',
        target: 'Order DB',
        action: `SELECT order ${found.orderId}`,
        status: 'SUCCESS',
        latencyMs: 3,
        detail: `Tìm thấy đơn ${found.orderId} (${found.orderStatus} / ${found.stockStatus}). Không cần gọi Inventory Service.`,
        payload: { database: 'Order DB', record: found }
      })
    );

    await emitStep(['client', 'order-api'], ['client->order-api'], `Trả về HTTP 200 OK cho đơn ${found.orderId}`, 'success');
    onLog?.(
      createLogEntry({
        protocol: 'REST',
        source: 'Order API',
        target: 'Client',
        action: `200 OK /orders/${found.orderId}`,
        status: 'SUCCESS',
        latencyMs: 9,
        detail: `Đơn ${found.orderId}: ${found.productName} x${found.quantity} — ${found.orderStatus} (${found.stockStatus}).`,
        payload: { httpStatus: 200, data: found }
      })
    );

    return {
      httpStatus: 200,
      endpoint: `GET /orders/${cleanId}`,
      found: true,
      order: found
    };
  }

  onLog?.(
    createLogEntry({
      protocol: 'DB',
      source: 'Order Service',
      target: 'Order DB',
      action: `SELECT order ${cleanId}`,
      status: 'REJECTED',
      latencyMs: 3,
      detail: `Không tìm thấy mã đơn "${cleanId}" trong Order DB.`,
      payload: { database: 'Order DB', orderId: cleanId, result: null }
    })
  );

  await emitStep(['client', 'order-api'], ['client->order-api'], `Trả về HTTP 404 Not Found cho mã ${cleanId}`, 'error');
  onLog?.(
    createLogEntry({
      protocol: 'REST',
      source: 'Order API',
      target: 'Client',
      action: `404 Not Found /orders/${cleanId}`,
      status: 'REJECTED',
      latencyMs: 8,
      detail: `Không tồn tại đơn hàng ${cleanId} trong Order DB.`,
      payload: { httpStatus: 404, error: 'ORDER_NOT_FOUND', orderId: cleanId }
    })
  );

  return {
    httpStatus: 404,
    endpoint: `GET /orders/${cleanId}`,
    found: false,
    error: `Không tìm thấy đơn hàng có mã "${cleanId}".`
  };
}

/**
 * Mô phỏng POST /orders
 * Luồng chính:
 * Client -> Order API -> Order Service -> gRPC -> Inventory Service -> Inventory DB
 * Đồng thời Order Service ghi nhận kết quả vào Order DB tách biệt.
 */
export async function runCreateOrderSimulation({
  productId,
  quantity,
  customerName,
  mode = 'reserve',
  inventoryDb,
  orderDb,
  stepDelay = 240,
  onStep,
  onLog
}) {
  const qty = Number(quantity);
  const cleanCustomer = (customerName || '').trim() || 'Khách hàng Demo';
  const emitStep = async (activeNodes, activeEdges, label, tone = 'info') => {
    onStep?.({ activeNodes, activeEdges, label, tone });
    await sleep(stepDelay);
  };

  // Sinh mã đơn kế tiếp
  const nextNumber =
    orderDb.reduce((max, item) => {
      const num = parseInt(item.orderId.replace(/\D/g, ''), 10);
      return Number.isFinite(num) && num > max ? num : max;
    }, 1000) + 1;
  const newOrderId = `ORD-${nextNumber}`;

  await emitStep(['client', 'order-api'], ['client->order-api'], `Client gửi POST /orders (${productId}, SL: ${qty})`);
  onLog?.(
    createLogEntry({
      protocol: 'REST',
      source: 'Client',
      target: 'Order API',
      action: `POST /orders (${newOrderId})`,
      status: 'INFO',
      latencyMs: 6,
      detail: `Nhận yêu cầu đặt hàng ${productId} x ${qty} từ "${cleanCustomer}" (chế độ: ${mode === 'reserve' ? 'Giữ tồn' : 'Trừ trực tiếp'}).`,
      payload: {
        method: 'POST',
        path: '/orders',
        body: { customerName: cleanCustomer, productId, quantity: qty, mode }
      }
    })
  );

  const targetProduct = inventoryDb.find((p) => p.productId === productId);
  if (!targetProduct || !Number.isInteger(qty) || qty <= 0) {
    await emitStep(['order-api'], ['client->order-api'], 'Order API từ chối dữ liệu đầu vào không hợp lệ (400 Bad Request)', 'error');
    onLog?.(
      createLogEntry({
        protocol: 'REST',
        source: 'Order API',
        target: 'Client',
        action: '400 Bad Request /orders',
        status: 'REJECTED',
        latencyMs: 4,
        detail: 'Số lượng phải là số nguyên dương và mã sản phẩm phải hợp lệ.',
        payload: { httpStatus: 400, error: 'INVALID_REQUEST' }
      })
    );
    return {
      httpStatus: 400,
      accepted: false,
      error: 'Dữ liệu đầu vào không hợp lệ (số lượng phải >= 1).',
      nextInventoryDb: inventoryDb,
      nextOrderDb: orderDb
    };
  }

  await emitStep(['order-api', 'order-service'], ['order-api->order-service'], `Order API chuyển tiếp tới Order Service khởi tạo ${newOrderId} (PENDING)`);

  // Order Service ghi bản nháp PENDING vào Order DB
  const nowIso = new Date().toISOString();
  await emitStep(['order-service', 'order-db'], ['order-service->order-db'], `Order Service ghi đơn ${newOrderId} trạng thái PENDING vào Order DB`);
  onLog?.(
    createLogEntry({
      protocol: 'DB',
      source: 'Order Service',
      target: 'Order DB',
      action: `INSERT ${newOrderId} (PENDING)`,
      status: 'INFO',
      latencyMs: 4,
      detail: `Lưu tạm đơn hàng ${newOrderId} với trạng thái PENDING vào Order DB trước khi gọi gRPC.`,
      payload: {
        database: 'Order DB',
        orderId: newOrderId,
        orderStatus: 'PENDING'
      }
    })
  );

  // Order Service -> gRPC CheckStock -> Inventory Service
  await emitStep(
    ['order-service', 'grpc-channel', 'inventory-service'],
    ['order-service->grpc', 'grpc->inventory-service'],
    `Order Service gọi gRPC CheckStock(${productId}, qty=${qty}) tới Inventory Service`
  );
  onLog?.(
    createLogEntry({
      protocol: 'gRPC',
      source: 'Order Service',
      target: 'Inventory Service',
      action: `CheckStock(${productId}, qty=${qty})`,
      status: 'INFO',
      latencyMs: 6,
      detail: `Kiểm tra số lượng khả dụng của ${targetProduct.name} qua gRPC.`,
      payload: {
        rpc: 'inventory.v1.InventoryGrpcService/CheckStock',
        request: { product_id: productId, requested_qty: qty }
      }
    })
  );

  // Inventory Service -> Inventory DB
  await emitStep(
    ['inventory-service', 'inventory-db'],
    ['inventory-service->inventory-db'],
    `Inventory Service đọc tồn kho ${productId} trên Inventory DB (khả dụng: ${targetProduct.availableQty})`
  );

  const sufficient = targetProduct.availableQty >= qty;

  if (sufficient) {
    const rpcMethod = mode === 'deduct' ? 'DeductStock' : 'ReserveStock';
    const nextStockStatus = mode === 'deduct' ? 'DEDUCTED' : 'RESERVED';

    await emitStep(
      ['order-service', 'grpc-channel', 'inventory-service'],
      ['order-service->grpc', 'grpc->inventory-service'],
      `Đủ hàng (${targetProduct.availableQty} >= ${qty}) → Order Service gọi gRPC ${rpcMethod}()`
    );

    const updatedProduct = {
      ...targetProduct,
      availableQty: targetProduct.availableQty - qty,
      reservedQty: mode === 'reserve' ? targetProduct.reservedQty + qty : targetProduct.reservedQty,
      deductedQty: mode === 'deduct' ? targetProduct.deductedQty + qty : targetProduct.deductedQty,
      version: targetProduct.version + 1,
      updatedAt: nowIso
    };

    const nextInventoryDb = inventoryDb.map((item) =>
      item.productId === productId ? updatedProduct : item
    );

    onLog?.(
      createLogEntry({
        protocol: 'gRPC',
        source: 'Order Service',
        target: 'Inventory Service',
        action: `${rpcMethod}(${productId}, qty=${qty})`,
        status: 'SUCCESS',
        latencyMs: 9,
        detail: `${rpcMethod} thành công: khả dụng ${targetProduct.availableQty} → ${updatedProduct.availableQty}, version ${targetProduct.version} → ${updatedProduct.version}.`,
        payload: {
          rpc: `inventory.v1.InventoryGrpcService/${rpcMethod}`,
          request: {
            order_id: newOrderId,
            product_id: productId,
            quantity: qty,
            expected_version: targetProduct.version
          },
          response: {
            success: true,
            status: nextStockStatus,
            remaining_available_qty: updatedProduct.availableQty,
            total_reserved_qty: updatedProduct.reservedQty,
            new_version: updatedProduct.version
          }
        }
      })
    );

    await emitStep(
      ['inventory-service', 'inventory-db'],
      ['inventory-service->inventory-db'],
      `Inventory DB cập nhật ${productId}: khả dụng còn ${updatedProduct.availableQty} (version ${updatedProduct.version})`,
      'success'
    );
    onLog?.(
      createLogEntry({
        protocol: 'DB',
        source: 'Inventory Service',
        target: 'Inventory DB',
        action: `UPDATE ${productId} (${nextStockStatus})`,
        status: 'SUCCESS',
        latencyMs: 5,
        detail: `Cập nhật Inventory DB thành công: availableQty=${updatedProduct.availableQty}, reservedQty=${updatedProduct.reservedQty}.`,
        payload: { database: 'Inventory DB', updatedRecord: updatedProduct }
      })
    );

    const newOrder = {
      orderId: newOrderId,
      customerName: cleanCustomer,
      productId: targetProduct.productId,
      productName: targetProduct.name,
      quantity: qty,
      totalAmount: targetProduct.unitPrice * qty,
      orderStatus: 'ACCEPTED',
      stockStatus: nextStockStatus,
      mode,
      grpcMethod: rpcMethod,
      reason:
        mode === 'reserve'
          ? `Đủ hàng — đã giữ ${qty} sản phẩm trong Inventory DB (version ${targetProduct.version} → ${updatedProduct.version}).`
          : `Đủ hàng — đã trừ thẳng ${qty} sản phẩm khỏi Inventory DB (version ${targetProduct.version} → ${updatedProduct.version}).`,
      createdAt: nowIso
    };

    const nextOrderDb = [newOrder, ...orderDb];

    await emitStep(
      ['order-service', 'order-db'],
      ['order-service->order-db'],
      `Order DB cập nhật ${newOrderId}: ACCEPTED / ${nextStockStatus}`,
      'success'
    );
    onLog?.(
      createLogEntry({
        protocol: 'DB',
        source: 'Order Service',
        target: 'Order DB',
        action: `UPDATE ${newOrderId} → ACCEPTED`,
        status: 'SUCCESS',
        latencyMs: 4,
        detail: `Ghi nhận trạng thái ACCEPTED / ${nextStockStatus} vào Order DB.`,
        payload: { database: 'Order DB', order: newOrder }
      })
    );

    await emitStep(
      ['client', 'order-api'],
      ['client->order-api'],
      `Order API trả HTTP 201 Created — Đơn ${newOrderId} được CHẤP NHẬN (${nextStockStatus})`,
      'success'
    );
    onLog?.(
      createLogEntry({
        protocol: 'REST',
        source: 'Order API',
        target: 'Client',
        action: `201 Created (${newOrderId})`,
        status: 'SUCCESS',
        latencyMs: 28,
        detail: `Đặt hàng thành công: ${newOrderId} (${targetProduct.name} x${qty}) → ACCEPTED / ${nextStockStatus}.`,
        payload: { httpStatus: 201, order: newOrder }
      })
    );

    return {
      httpStatus: 201,
      accepted: true,
      order: newOrder,
      updatedProductId: productId,
      nextInventoryDb,
      nextOrderDb
    };
  }

  // Nhánh KHÔNG ĐỦ HÀNG: Từ chối đơn, KHÔNG làm sai lệch Inventory DB
  onLog?.(
    createLogEntry({
      protocol: 'gRPC',
      source: 'Inventory Service',
      target: 'Order Service',
      action: `CheckStockResponse(OUT_OF_STOCK)`,
      status: 'REJECTED',
      latencyMs: 7,
      detail: `Không đủ tồn kho cho ${productId}: khả dụng ${targetProduct.availableQty} < yêu cầu ${qty}. Không thực hiện trừ kho.`,
      payload: {
        rpc: 'inventory.v1.InventoryGrpcService/CheckStock',
        response: {
          sufficient: false,
          available_qty: targetProduct.availableQty,
          requested_qty: qty,
          status: 'OUT_OF_STOCK',
          message: 'Số lượng tồn kho khả dụng không đủ để đáp ứng đơn hàng.'
        }
      }
    })
  );

  const rejectedOrder = {
    orderId: newOrderId,
    customerName: cleanCustomer,
    productId: targetProduct.productId,
    productName: targetProduct.name,
    quantity: qty,
    totalAmount: targetProduct.unitPrice * qty,
    orderStatus: 'REJECTED',
    stockStatus: 'OUT_OF_STOCK',
    mode,
    grpcMethod: 'CheckStock',
    reason: `Không đủ hàng: yêu cầu ${qty} nhưng tồn khả dụng chỉ còn ${targetProduct.availableQty}. Inventory DB được bảo toàn nguyên vẹn.`,
    createdAt: nowIso
  };

  const nextOrderDb = [rejectedOrder, ...orderDb];

  await emitStep(
    ['order-service', 'order-db'],
    ['order-service->order-db'],
    `Order DB ghi nhận ${newOrderId}: REJECTED / OUT_OF_STOCK (Inventory DB không đổi)`,
    'error'
  );
  onLog?.(
    createLogEntry({
      protocol: 'DB',
      source: 'Order Service',
      target: 'Order DB',
      action: `UPDATE ${newOrderId} → REJECTED`,
      status: 'REJECTED',
      latencyMs: 4,
      detail: `Đơn ${newOrderId} bị từ chối (OUT_OF_STOCK). Inventory DB giữ nguyên ${targetProduct.availableQty} sản phẩm.`,
      payload: { database: 'Order DB', order: rejectedOrder }
    })
  );

  await emitStep(
    ['client', 'order-api'],
    ['client->order-api'],
    `Order API trả HTTP 409 Conflict — Từ chối đơn ${newOrderId} (OUT_OF_STOCK)`,
    'error'
  );
  onLog?.(
    createLogEntry({
      protocol: 'REST',
      source: 'Order API',
      target: 'Client',
      action: `409 Conflict (${newOrderId})`,
      status: 'REJECTED',
      latencyMs: 21,
      detail: `Từ chối đơn ${newOrderId} do hết hàng. Không làm sai lệch tồn kho hiện có.`,
      payload: { httpStatus: 409, order: rejectedOrder }
    })
  );

  return {
    httpStatus: 409,
    accepted: false,
    order: rejectedOrder,
    availableQty: targetProduct.availableQty,
    requestedQty: qty,
    nextInventoryDb: inventoryDb,
    nextOrderDb
  };
}

