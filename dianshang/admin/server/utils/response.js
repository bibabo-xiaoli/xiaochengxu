// 统一响应格式工具类
class Response {
  // 成功响应
  static success(res, data = null, message = '操作成功', code = 0) {
    return res.status(200).json({
      code,
      message,
      data
    });
  }

  // 错误响应
  static error(res, message = '操作失败', code = 500, data = null) {
    const statusCode = code >= 400 && code < 600 ? code : 500;
    return res.status(statusCode).json({
      code,
      message,
      data
    });
  }

  // 分页响应
  static paginate(res, data, page, limit, total, message = '获取成功') {
    return res.status(200).json({
      code: 0,
      message,
      data: {
        list: data,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  }
}

module.exports = Response;

