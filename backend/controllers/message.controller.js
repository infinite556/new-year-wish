import {
  createMessage as createMessageService,
  getMyMessages as getMyMessagesService,
  getMyMessagesCount as getMyMessagesCountService,
} from "../services/message.service.js";
import { catchAsync } from "../utils/catchAsync.js";

export const createMessage = catchAsync(async (req, res) => {
  const result = await createMessageService(req.params.slug, req.body);
  res.status(201).json({
    status: "success",
    message: "Message submitted successfully.",
    data: result,
  });
});

export const getMyMessages = catchAsync(async (req, res) => {
  const messages = await getMyMessagesService(req.user._id);
  res.status(200).json({
    status: "success",
    data: { messages },
  });
});

export const getMyMessagesCount = catchAsync(async (req, res) => {
  const result = await getMyMessagesCountService(req.user._id);
  res.status(200).json({
    status: "success",
    data: result,
  });
});
