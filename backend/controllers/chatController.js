"use strict";

const { answerQuery } = require("../services/chatService");

async function handleChat(req, res, next) {
  try {
    const { prescriptionData, userQuery } = req.body;

    if (!prescriptionData || !userQuery) {
      return res.status(400).json({
        success: false,
        message: "Missing prescriptionData or userQuery in request body"
      });
    }

    const answer = await answerQuery(prescriptionData, userQuery);

    return res.status(200).json({
      success: true,
      answer
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { handleChat };
