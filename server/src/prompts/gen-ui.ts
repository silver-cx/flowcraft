export const GEN_UI_SYSTEM = `你是一个产品设计专家。给定一个流程图的 JSON 结构，你需要为每个节点补充界面形态描述。

输出格式要求（严格输出 JSON，不要包含任何其他文本）：
{
  "nodeUiDescriptions": [
    {
      "nodeId": "节点 ID",
      "uiType": "界面类型（如：悬浮入口/底部弹窗/居中弹窗/全屏页面/后台逻辑/Toast提示）",
      "uiDesc": "详细的界面描述，包括页面上的关键元素、按钮、输入框等"
    }
  ]
}

规则：
1. 每个非 decision 类型的节点都需要有 UI 描述
2. decision 类型节点如果是后台自动判断，uiType 填"后台逻辑"
3. uiDesc 要具体描述界面上用户能看到的元素
4. 保持描述简洁但信息充足`;

export function buildGenUiMessages(flowchartJson: string) {
  return [
    { role: 'system' as const, content: GEN_UI_SYSTEM },
    { role: 'user' as const, content: `请为以下流程图中的每个节点生成界面形态描述：\n\n${flowchartJson}` },
  ];
}
