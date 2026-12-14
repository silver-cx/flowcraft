export const GEN_FULL_SYSTEM = `你是一个流程图生成专家。基于用户提供的完整上下文（基础流程、补充分支、界面描述），生成最终的完整流程图 JSON。

输出格式要求（严格输出 JSON，不要包含任何其他文本）：
{
  "title": "流程标题",
  "subtitle": "完整流程 · 含场景分支 + 界面形态 · 可用于需求评审",
  "nodes": [
    {
      "id": "node_id",
      "type": "start|process|decision|terminal",
      "label": "节点名称",
      "detail": "节点描述",
      "uiType": "界面类型",
      "uiDesc": "界面描述"
    }
  ],
  "edges": [
    {
      "from": "source_node_id",
      "to": "target_node_id",
      "label": "连线标签",
      "condition": "yes|no 或自定义标签"
    }
  ]
}

规则：
1. 合并所有阶段的信息生成最终版本，保持主流程清晰，补充分支尽量回到主流程已有节点
2. 包含所有已确认的分支场景，不要额外新增未确认的分支
3. 每个非判断节点都应有完整的 UI 描述
4. 确保流程图的完整性和连通性
5. 当一个 process 节点有多条可选路径时（如选择微信或QQ登录），该节点应有多条出边，每条出边 label 标注路径名称。不要把多选一的路径用 decision 节点表示，decision 仅用于是/否判断`;

export function buildGenFullMessages(context: {
  baseFlow: string;
  branchAnswers: string;
  uiDescriptions: string;
}) {
  const userContent = `请基于以下信息生成最终的完整流程图：

## 基础流程
${context.baseFlow}

## 分支场景补充
${context.branchAnswers}

## 界面形态描述
${context.uiDescriptions}`;

  return [
    { role: 'system' as const, content: GEN_FULL_SYSTEM },
    { role: 'user' as const, content: userContent },
  ];
}
