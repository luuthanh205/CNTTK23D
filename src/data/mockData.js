export const PROJECT_META = {
  topicNumber: '13',
  topicTitle: 'Hệ thống quản lý tồn kho đa dịch vụ',
  studentName: 'Lưu Văn Thành',
  studentId: 'dtc245200351'
};

export const INITIAL_INVENTORY_DB = [
  {
    productId: 'SP001',
    sku: 'LAP-DELL-XPS13',
    name: 'Laptop Dell XPS 13',
    warehouse: 'Hà Nội',
    unitPrice: 32500000,
    availableQty: 13,
    reservedQty: 2,
    deductedQty: 0,
    version: 3
  },
  {
    productId: 'SP002',
    sku: 'ACC-LOGI-MX3',
    name: 'Chuột Logitech MX Master 3',
    warehouse: 'TP.HCM',
    unitPrice: 2450000,
    availableQty: 50,
    reservedQty: 0,
    deductedQty: 0,
    version: 1
  },
  {
    productId: 'SP003',
    sku: 'KEY-CHRON-K2',
    name: 'Bàn phím cơ Keychron K2',
    warehouse: 'Đà Nẵng',
    unitPrice: 1950000,
    availableQty: 30,
    reservedQty: 0,
    deductedQty: 0,
    version: 1
  },
  {
    productId: 'SP004',
    sku: 'MON-LG-UW29',
    name: 'Màn hình LG UltraWide 29"',
    warehouse: 'Hà Nội',
    unitPrice: 6800000,
    availableQty: 4,
    reservedQty: 0,
    deductedQty: 0,
    version: 2
  },
  {
    productId: 'SP005',
    sku: 'AUD-SONY-XM5',
    name: 'Tai nghe Sony WH-1000XM5',
    warehouse: 'TP.HCM',
    unitPrice: 7490000,
    availableQty: 0,
    reservedQty: 0,
    deductedQty: 5,
    version: 4
  }
];

export const INITIAL_ORDER_DB = [
  {
    orderId: 'ORD-1001',
    customerName: 'Nguyễn Minh Quân',
    productId: 'SP001',
    productName: 'Laptop Dell XPS 13',
    quantity: 2,
    totalAmount: 65000000,
    orderStatus: 'ACCEPTED',
    stockStatus: 'RESERVED',
    mode: 'reserve',
    reason: 'Đủ tồn kho — đã giữ 2 sản phẩm trong Inventory DB (v2 → v3).',
    createdAt: '2026-12-17T08:30:00Z'
  },
  {
    orderId: 'ORD-1002',
    customerName: 'Trần Thu Hà',
    productId: 'SP005',
    productName: 'Tai nghe Sony WH-1000XM5',
    quantity: 1,
    totalAmount: 7490000,
    orderStatus: 'REJECTED',
    stockStatus: 'OUT_OF_STOCK',
    mode: 'reserve',
    reason: 'Không đủ hàng: yêu cầu 1, khả dụng 0. Inventory DB giữ nguyên.',
    createdAt: '2026-12-17T09:12:00Z'
  }
];

export const INITIAL_LOGS = [
  {
    id: 'LOG-INIT-1',
    timestamp: '08:30:00',
    protocol: 'REST',
    source: 'Client',
    target: 'Order API',
    action: 'POST /orders (ORD-1001)',
    status: 'SUCCESS',
    latencyMs: 12,
    detail: 'Tạo đơn ORD-1001: SP001 x 2 → ACCEPTED / RESERVED',
    payload: {
      request: { customerName: 'Nguyễn Minh Quân', productId: 'SP001', quantity: 2 },
      response: { orderId: 'ORD-1001', orderStatus: 'ACCEPTED', stockStatus: 'RESERVED' }
    }
  },
  {
    id: 'LOG-INIT-2',
    timestamp: '09:12:00',
    protocol: 'gRPC',
    source: 'Order Service',
    target: 'Inventory Service',
    action: 'CheckStock(SP005, qty=1)',
    status: 'REJECTED',
    latencyMs: 8,
    detail: 'Kiểm tra tồn kho SP005 thất bại: available=0 < requested=1 → OUT_OF_STOCK',
    payload: {
      grpcRequest: { product_id: 'SP005', requested_qty: 1 },
      grpcResponse: { sufficient: false, available_qty: 0, status: 'OUT_OF_STOCK' }
    }
  }
];

export const REST_API_SPECS = [
  {
    method: 'GET',
    path: '/products',
    summary: 'Lấy danh sách sản phẩm và số lượng tồn kho hiện tại',
    flow: 'Client → Order API → Order Service → gRPC (ListProducts) → Inventory Service → Inventory DB',
    responseStatus: '200 OK',
    sample: `{
  "total": 5,
  "items": [
    { "productId": "SP001", "name": "Laptop Dell XPS 13", "availableQty": 13, "reservedQty": 2, "version": 3 }
  ]
}`
  },
  {
    method: 'POST',
    path: '/orders',
    summary: 'Tạo đơn hàng mới; Order Service gọi gRPC kiểm tra & giữ/trừ tồn kho',
    flow: 'Client → Order API → Order Service → gRPC (CheckStock + Reserve/DeductStock) → Inventory DB + Order DB',
    responseStatus: '201 Created / 409 Conflict',
    sample: `// Request
{ "customerName": "Lê Hoàng Nam", "productId": "SP001", "quantity": 2, "mode": "reserve" }

// Response 201 (Đủ hàng) | 409 (OUT_OF_STOCK)
{ "orderId": "ORD-1003", "orderStatus": "ACCEPTED", "stockStatus": "RESERVED" }`
  },
  {
    method: 'GET',
    path: '/orders/{id}',
    summary: 'Tra cứu chi tiết và trạng thái đơn hàng theo ID',
    flow: 'Client → Order API → Order Service → Order DB (truy vấn độc lập)',
    responseStatus: '200 OK / 404 Not Found',
    sample: `{
  "orderId": "ORD-1001",
  "productId": "SP001",
  "quantity": 2,
  "orderStatus": "ACCEPTED",
  "stockStatus": "RESERVED"
}`
  }
];

export const GRPC_PROTO_CODE = `syntax = "proto3";

package inventory.v1;

service InventoryGrpcService {
  rpc ListProducts (ListProductsRequest) returns (ListProductsResponse);
  rpc CheckStock (CheckStockRequest) returns (CheckStockResponse);
  rpc ReserveStock (StockMutationRequest) returns (StockMutationResponse);
  rpc DeductStock (StockMutationRequest) returns (StockMutationResponse);
  rpc ReleaseStock (StockMutationRequest) returns (StockMutationResponse);
}

enum StockResultStatus {
  STOCK_RESULT_STATUS_UNSPECIFIED = 0;
  AVAILABLE = 1;
  RESERVED = 2;
  DEDUCTED = 3;
  RELEASED = 4;
  OUT_OF_STOCK = 5;
  PRODUCT_NOT_FOUND = 6;
  VERSION_CONFLICT = 7;
}

message ListProductsRequest {
  string warehouse_filter = 1;
}

message ProductStockItem {
  string product_id = 1;
  string sku = 2;
  string product_name = 3;
  int32 available_qty = 4;
  int32 reserved_qty = 5;
  int64 version = 6;
}

message ListProductsResponse {
  repeated ProductStockItem items = 1;
}

message CheckStockRequest {
  string product_id = 1;
  int32 requested_qty = 2;
}

message CheckStockResponse {
  bool sufficient = 1;
  int32 available_qty = 2;
  int64 current_version = 3;
  StockResultStatus status = 4;
  string message = 5;
}

message StockMutationRequest {
  string order_id = 1;
  string product_id = 2;
  int32 quantity = 3;
  int64 expected_version = 4;
}

message StockMutationResponse {
  bool success = 1;
  StockResultStatus status = 2;
  int32 remaining_available_qty = 3;
  int32 total_reserved_qty = 4;
  int64 new_version = 5;
  string message = 6;
}`;
