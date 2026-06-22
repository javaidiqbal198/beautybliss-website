import { Request, Response } from 'express';
import { reviewService } from './review.service';
import { asyncHandler } from '../../utils/asyncHandler';

export const reviewController = {
  submit: asyncHandler(async (req: Request, res: Response) => {
    const { productId, slug } = req.body;
    await reviewService.submit(
      req.user!.id,
      productId,
      Number(req.body.rating),
      String(req.body.body),
      req.body.title ? String(req.body.title) : undefined
    );
    req.flash?.('success', 'Thank you for your review!');
    res.redirect(`/products/${slug}#reviews`);
  }),

  // ---- API ----
  apiSubmit: asyncHandler(async (req: Request, res: Response) => {
    await reviewService.submit(
      req.user!.id,
      req.body.productId,
      Number(req.body.rating),
      String(req.body.body),
      req.body.title
    );
    res.status(201).json({ success: true });
  }),

  apiList: asyncHandler(async (req: Request, res: Response) => {
    res.json({ success: true, data: await reviewService.listForProduct(req.params.productId) });
  }),
};
