export default async function handler(req, res) {
  try {
    const body = req.body;

    // ✅ Step 1: 飞书 challenge 验证
    if (body && body.challenge) {
      return res.status(200).json({ challenge: body.challenge });
    }

    // ✅ Step 2: 接收事件消息（后续可自定义逻辑）
    console.log("Feishu Event:", body);

    // 返回成功响应
    return res.status(200).json({ code: 0, msg: "ok" });
  } catch (error) {
    console.error("Callback Error:", error);
    return res.status(500).json({ code: 1, msg: "error" });
  }
}
