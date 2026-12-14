export class BaseController {
  protected success(data: any = {}, metadata: any = {}) {
    return {
      success: true,
      data,
      metadata,
    };
  }

  protected fail(message: any = {}, code?: number) {
    return {
      success: false,
      message,
      code,
    };
  }
}