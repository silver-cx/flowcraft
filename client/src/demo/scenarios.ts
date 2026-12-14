import type { FlowChart, FlowNode, FlowEdge, BranchQuestion } from '../stores/useStore';
import { wireframe, type WireSpec } from './wireframe';

export interface DemoQuestion {
  id: string;
  question: string;
  relatedNodeId: string;
  options: string[];
}

type Patch = { q?: string; unless?: string };

export interface DemoScenario {
  id: string;
  title: string;
  description: string;
  rawInput: string;
  parsed: FlowChart;
  questions: DemoQuestion[];
  /** 已完成示例里每个问题采用的选项下标，null 表示"无此场景" */
  recommended: Record<string, number | null>;
  ui: { nodeId: string; uiType: string; uiDesc: string }[];
  finalSubtitle: string;
  /** q：选中该问题第一个选项时才出现；unless：选中后被替换 */
  finalNodes: (FlowNode & Patch)[];
  finalEdges: (FlowEdge & Patch)[];
  wires: Record<string, WireSpec>;
}

type UiMap = Record<string, { uiType: string; uiDesc: string }>;

function enrich<T extends FlowNode>(nodes: T[], ui: UiMap): T[] {
  return nodes.map(n => ({ ...n, ...ui[n.id] }));
}

function uiList(ui: UiMap, nodes: FlowNode[]) {
  return nodes.map(n => ({ nodeId: n.id, uiType: ui[n.id].uiType, uiDesc: ui[n.id].uiDesc }));
}

/* ─── 电商下单支付 ─── */

const ecNodes: FlowNode[] = [
  { id: 'n_start', type: 'start', label: '商品详情页', detail: '用户选好规格，点击「立即购买」' },
  { id: 'n_check_login', type: 'decision', label: '是否已登录', detail: '校验用户登录态' },
  { id: 'n_login', type: 'process', label: '登录页', detail: '手机号 + 验证码登录' },
  { id: 'n_confirm', type: 'process', label: '确认订单页', detail: '核对收货地址、商品与优惠券' },
  { id: 'n_check_stock', type: 'decision', label: '库存是否充足', detail: '提交订单时校验并锁定库存' },
  { id: 'n_stock_out', type: 'terminal', label: '库存不足提示', detail: '提示商品缺货' },
  { id: 'n_cashier', type: 'process', label: '收银台', detail: '选择支付方式' },
  { id: 'n_pay_wechat', type: 'process', label: '微信支付', detail: '拉起微信完成支付' },
  { id: 'n_pay_alipay', type: 'process', label: '支付宝支付', detail: '拉起支付宝完成支付' },
  { id: 'n_result', type: 'terminal', label: '支付结果页', detail: '支付成功，订单进入待发货' },
];

const ecEdges: FlowEdge[] = [
  { from: 'n_start', to: 'n_check_login', label: '立即购买' },
  { from: 'n_check_login', to: 'n_confirm', label: '已登录', condition: 'yes' },
  { from: 'n_check_login', to: 'n_login', label: '未登录', condition: 'no' },
  { from: 'n_login', to: 'n_confirm', label: '登录成功' },
  { from: 'n_confirm', to: 'n_check_stock', label: '提交订单' },
  { from: 'n_check_stock', to: 'n_cashier', label: '库存充足', condition: 'yes' },
  { from: 'n_check_stock', to: 'n_stock_out', label: '库存不足', condition: 'no' },
  { from: 'n_cashier', to: 'n_pay_wechat', label: '微信支付' },
  { from: 'n_cashier', to: 'n_pay_alipay', label: '支付宝支付' },
  { from: 'n_pay_wechat', to: 'n_result', label: '支付成功' },
  { from: 'n_pay_alipay', to: 'n_result', label: '支付成功' },
];

const ecUi: UiMap = {
  n_start: { uiType: '全屏页面', uiDesc: '商品主图、价格、规格选择，底部固定「加入购物车 / 立即购买」按钮' },
  n_check_login: { uiType: '后台逻辑', uiDesc: '校验登录 token，用户无感知' },
  n_login: { uiType: '全屏页面', uiDesc: '手机号输入框、获取验证码按钮、「登录」主按钮，底部勾选用户协议' },
  n_is_new: { uiType: '后台逻辑', uiDesc: '根据历史订单判断是否为新用户' },
  n_new_coupon: { uiType: '居中弹窗', uiDesc: '新人礼弹窗「首单立减 20 元，已自动使用」，按钮「知道了」' },
  n_confirm: { uiType: '全屏页面', uiDesc: '收货地址卡片、商品清单、优惠券入口、实付金额，底部「提交订单」按钮' },
  n_check_stock: { uiType: '后台逻辑', uiDesc: '提交订单时校验库存并预占 15 分钟' },
  n_stock_out: { uiType: 'Toast提示', uiDesc: 'Toast「商品库存不足，请重新选择」，1.5 秒后返回商品详情页' },
  n_cashier: { uiType: '底部弹窗', uiDesc: '展示应付金额与支付倒计时，支付方式列表（微信支付 / 支付宝），底部「确认支付」' },
  n_pay_wechat: { uiType: '全屏页面', uiDesc: '拉起微信支付，用户输入密码或指纹确认' },
  n_pay_alipay: { uiType: '全屏页面', uiDesc: '拉起支付宝收银台，用户确认付款' },
  n_result: { uiType: '全屏页面', uiDesc: '支付成功图标、实付金额，按钮「查看订单 / 继续逛逛」' },
};

const ecFinalNodes = enrich<FlowNode & Patch>([
  ecNodes[0],
  ecNodes[1],
  ecNodes[2],
  { id: 'n_is_new', type: 'decision', label: '是否新用户', detail: '首次下单的用户享受新人礼', q: 'q_2' },
  { id: 'n_new_coupon', type: 'process', label: '新人券自动叠加', detail: '首单立减 20 元', q: 'q_2' },
  ecNodes[3],
  ecNodes[4],
  { ...ecNodes[5], unless: 'q_1' },
  { ...ecNodes[5], type: 'process', detail: '提示缺货，引导返回商品详情页重选规格', q: 'q_1' },
  ...ecNodes.slice(6),
], ecUi);

const ecFinalEdges: DemoScenario['finalEdges'] = [
  { from: 'n_start', to: 'n_check_login', label: '立即购买' },
  { from: 'n_check_login', to: 'n_confirm', label: '已登录', condition: 'yes', unless: 'q_2' },
  { from: 'n_check_login', to: 'n_is_new', label: '已登录', condition: 'yes', q: 'q_2' },
  { from: 'n_check_login', to: 'n_login', label: '未登录', condition: 'no' },
  { from: 'n_login', to: 'n_confirm', label: '登录成功', unless: 'q_2' },
  { from: 'n_login', to: 'n_is_new', label: '登录成功', q: 'q_2' },
  { from: 'n_is_new', to: 'n_new_coupon', label: '新用户', condition: 'yes', q: 'q_2' },
  { from: 'n_is_new', to: 'n_confirm', label: '老用户', condition: 'no', q: 'q_2' },
  { from: 'n_new_coupon', to: 'n_confirm', label: '进入下单', q: 'q_2' },
  { from: 'n_confirm', to: 'n_check_stock', label: '提交订单' },
  { from: 'n_check_stock', to: 'n_cashier', label: '库存充足', condition: 'yes' },
  { from: 'n_check_stock', to: 'n_stock_out', label: '库存不足', condition: 'no' },
  { from: 'n_stock_out', to: 'n_start', label: '重选规格', q: 'q_1' },
  { from: 'n_cashier', to: 'n_pay_wechat', label: '微信支付' },
  { from: 'n_cashier', to: 'n_pay_alipay', label: '支付宝支付' },
  { from: 'n_pay_wechat', to: 'n_result', label: '支付成功' },
  { from: 'n_pay_alipay', to: 'n_result', label: '支付成功' },
];

const ecommerce: DemoScenario = {
  id: 'ecommerce',
  title: '电商下单支付流程',
  description: '示例 · 从商品详情到支付成功',
  rawInput: [
    '1. 用户在商品详情页选好规格，点击「立即购买」',
    '2. 判断用户是否已登录，未登录先跳转登录页，登录成功后回到下单流程',
    '3. 进入确认订单页，核对收货地址、商品和优惠券',
    '4. 提交订单时校验库存，库存不足时提示用户',
    '5. 库存充足则进入收银台，用户可以选择微信支付或支付宝支付',
    '6. 支付成功后展示支付结果页，订单进入待发货状态',
  ].join('\n'),
  parsed: { title: '电商下单支付流程', subtitle: '从商品详情页到支付成功的主链路', nodes: ecNodes, edges: ecEdges },
  questions: [
    { id: 'q_1', question: '提交订单时库存不足，用户接下来去哪里？', relatedNodeId: 'n_check_stock', options: ['提示缺货后返回商品详情页，重新选择规格', '停留在确认订单页，移除缺货商品后重新提交', '流程结束，只提示缺货'] },
    { id: 'q_2', question: '新用户和老用户的下单流程是否不同？', relatedNodeId: 'n_confirm', options: ['新用户进入确认订单页前自动叠加新人券，之后与老用户一致', '无差异，新老用户流程一致'] },
  ],
  recommended: { q_1: 0, q_2: 0 },
  ui: uiList(ecUi, ecNodes),
  finalSubtitle: '主流程：详情 → 登录 → 下单 → 支付，已合并补充场景',
  finalNodes: ecFinalNodes,
  finalEdges: ecFinalEdges,
  wires: {
    n_start: { lines: ['商品主图', '¥ 299.00', '规格：黑色 / M'], button: '立即购买' },
    n_login: { lines: ['手机号', '验证码　　　获取', '☑ 同意用户协议'], button: '登录' },
    n_new_coupon: { lines: ['首单立减 20 元'], button: '知道了' },
    n_confirm: { lines: ['收货地址', '商品 × 1　　¥299', '优惠券　　-¥20', '实付 ¥279'], button: '提交订单' },
    n_stock_out: { lines: ['商品库存不足，请重新选择', '商品详情'] },
    n_cashier: { lines: ['¥ 279.00　剩余 14:59', '○ 微信支付', '○ 支付宝'], button: '确认支付' },
    n_pay_wechat: { lines: ['微信支付', '¥ 279.00', '请输入支付密码'], button: '确认' },
    n_pay_alipay: { lines: ['支付宝', '¥ 279.00', '付款方式：余额'], button: '确认付款' },
    n_result: { lines: ['✓ 支付成功', '实付 ¥279.00', '查看订单'], button: '继续逛逛' },
  },
};

/* ─── 会员自动续费 ─── */

const mbNodes: FlowNode[] = [
  { id: 'b_start', type: 'start', label: '会员中心', detail: '用户点击「开通会员」' },
  { id: 'b_buy', type: 'process', label: '会员购买页', detail: '选择连续包月或单月购买' },
  { id: 'b_sign', type: 'process', label: '签约自动续费', detail: '确认自动续费协议' },
  { id: 'b_pay', type: 'process', label: '支付', detail: '完成首期支付' },
  { id: 'b_open', type: 'process', label: '开通会员权益', detail: '权益即时生效' },
  { id: 'b_check_renew', type: 'decision', label: '到期自动扣费是否成功', detail: '到期前一天发起扣费' },
  { id: 'b_renewed', type: 'terminal', label: '续期成功', detail: '会员有效期顺延一个月' },
  { id: 'b_notify', type: 'terminal', label: '短信提醒手动续费', detail: '扣费失败，提醒用户手动续费' },
];

const mbEdges: FlowEdge[] = [
  { from: 'b_start', to: 'b_buy', label: '开通会员' },
  { from: 'b_buy', to: 'b_sign', label: '连续包月' },
  { from: 'b_buy', to: 'b_pay', label: '单月购买' },
  { from: 'b_sign', to: 'b_pay', label: '签约完成' },
  { from: 'b_pay', to: 'b_open', label: '支付成功' },
  { from: 'b_open', to: 'b_check_renew', label: '到期前一天' },
  { from: 'b_check_renew', to: 'b_renewed', label: '扣费成功', condition: 'yes' },
  { from: 'b_check_renew', to: 'b_notify', label: '扣费失败', condition: 'no' },
];

const mbUi: UiMap = {
  b_start: { uiType: '全屏页面', uiDesc: '会员权益介绍、当前会员状态，主按钮「开通会员」' },
  b_buy: { uiType: '全屏页面', uiDesc: '套餐卡片：连续包月（首月优惠，默认选中）/ 单月购买，底部「立即开通」' },
  b_sign: { uiType: '底部弹窗', uiDesc: '自动续费协议摘要、续费金额与扣款日期，按钮「同意并签约」' },
  b_pay: { uiType: '底部弹窗', uiDesc: '应付金额、支付方式选择，底部「确认支付」' },
  b_open: { uiType: '全屏页面', uiDesc: '开通成功页，展示会员有效期与权益清单' },
  b_is_auto: { uiType: '后台逻辑', uiDesc: '根据签约状态判断到期处理方式' },
  b_check_renew: { uiType: '后台逻辑', uiDesc: '到期前 24 小时发起代扣' },
  b_renewed: { uiType: 'Toast提示', uiDesc: '推送通知「会员已自动续期」' },
  b_notify: { uiType: '后台逻辑', uiDesc: '发送短信，附带手动续费短链' },
  b_grace: { uiType: '后台逻辑', uiDesc: '宽限期 3 天内权益保留，期满检查是否已续费' },
  b_expired: { uiType: '全屏页面', uiDesc: '会员中心展示「会员已过期」，主按钮「重新开通」' },
  b_remind: { uiType: '后台逻辑', uiDesc: '到期前 3 天推送续费提醒，点击直达会员购买页' },
};

const mbFinalNodes = enrich<FlowNode & Patch>([
  ...mbNodes.slice(0, 5),
  { id: 'b_is_auto', type: 'decision', label: '是否连续包月用户', detail: '单月用户不自动扣费', q: 'q_1' },
  mbNodes[5],
  mbNodes[6],
  { ...mbNodes[7], unless: 'q_2' },
  { ...mbNodes[7], type: 'process', detail: '扣费失败，进入 3 天宽限期并短信提醒', q: 'q_2' },
  { id: 'b_grace', type: 'decision', label: '宽限期内是否续费', detail: '宽限期 3 天，权益保留', q: 'q_2' },
  { id: 'b_expired', type: 'terminal', label: '会员到期失效', detail: '权益停止，可重新开通', q: 'q_2' },
  { id: 'b_remind', type: 'terminal', label: '到期提醒续费', detail: '单月用户到期前推送续费提醒', q: 'q_1' },
], mbUi);

const mbFinalEdges: DemoScenario['finalEdges'] = [
  { from: 'b_start', to: 'b_buy', label: '开通会员' },
  { from: 'b_buy', to: 'b_sign', label: '连续包月' },
  { from: 'b_buy', to: 'b_pay', label: '单月购买' },
  { from: 'b_sign', to: 'b_pay', label: '签约完成' },
  { from: 'b_pay', to: 'b_open', label: '支付成功' },
  { from: 'b_open', to: 'b_check_renew', label: '到期前一天', unless: 'q_1' },
  { from: 'b_open', to: 'b_is_auto', label: '到期前', q: 'q_1' },
  { from: 'b_is_auto', to: 'b_check_renew', label: '连续包月', condition: 'yes', q: 'q_1' },
  { from: 'b_is_auto', to: 'b_remind', label: '单月用户', condition: 'no', q: 'q_1' },
  { from: 'b_check_renew', to: 'b_renewed', label: '扣费成功', condition: 'yes' },
  { from: 'b_check_renew', to: 'b_notify', label: '扣费失败', condition: 'no' },
  { from: 'b_notify', to: 'b_grace', label: '进入宽限期', q: 'q_2' },
  { from: 'b_grace', to: 'b_renewed', label: '已手动续费', condition: 'yes', q: 'q_2' },
  { from: 'b_grace', to: 'b_expired', label: '未续费', condition: 'no', q: 'q_2' },
];

const membership: DemoScenario = {
  id: 'membership',
  title: '会员自动续费流程',
  description: '示例 · 连续包月签约与到期扣费',
  rawInput: [
    '1. 用户在会员中心点击「开通会员」，进入会员购买页',
    '2. 用户选择连续包月或单月购买',
    '3. 选择连续包月需要先签约自动续费协议，选择单月则直接支付',
    '4. 支付成功后开通会员权益',
    '5. 到期前一天系统自动扣费续期，扣费失败时短信提醒用户手动续费',
  ].join('\n'),
  parsed: { title: '会员自动续费流程', subtitle: '连续包月签约、首期支付与到期扣费', nodes: mbNodes, edges: mbEdges },
  questions: [
    { id: 'q_1', question: '单月购买的用户到期后，是否也走自动扣费？', relatedNodeId: 'b_open', options: ['不自动扣费，到期前推送续费提醒，流程在提醒处结束', '与连续包月用户一致，到期自动扣费'] },
    { id: 'q_2', question: '自动扣费失败后，会员权益如何处理？', relatedNodeId: 'b_check_renew', options: ['进入 3 天宽限期，期间手动续费则回到「续期成功」，否则会员失效', '立即停止会员权益，流程在短信提醒处结束'] },
  ],
  recommended: { q_1: 0, q_2: 0 },
  ui: uiList(mbUi, mbNodes),
  finalSubtitle: '主流程：开通 → 签约/支付 → 到期续费，已合并补充场景',
  finalNodes: mbFinalNodes,
  finalEdges: mbFinalEdges,
  wires: {
    b_start: { lines: ['普通用户', '权益：免广告', '权益：专属皮肤', '权益：云空间 100G'], button: '开通会员' },
    b_buy: { lines: ['● 连续包月 ¥12/月', '○ 单月购买 ¥18', '首月特惠 ¥6'], button: '立即开通' },
    b_sign: { lines: ['每月 18 日自动扣费 ¥12', '可随时取消'], button: '同意并签约' },
    b_pay: { lines: ['应付 ¥6.00', '○ 微信支付', '○ 支付宝'], button: '确认支付' },
    b_open: { lines: ['✓ 开通成功', '有效期至 11-18', '权益清单'], button: '去使用' },
    b_renewed: { lines: ['会员已自动续期', '会员中心'] },
    b_expired: { lines: ['会员已过期', '权益已停止'], button: '重新开通' },
  },
};

export const SCENARIOS: DemoScenario[] = [ecommerce, membership];

export function getScenario(id?: string | null): DemoScenario {
  return SCENARIOS.find(s => s.id === id) || SCENARIOS[0];
}

/** 按访客在第二步的回答拼出最终流程图：选了第一个选项的问题才合入对应分支 */
export function buildFinal(sc: DemoScenario, answers: BranchQuestion[], base?: FlowChart | null): FlowChart {
  const applied = new Set(
    sc.questions.filter(q => answers.find(a => a.id === q.id && !a.excluded && a.answer === q.options[0])).map(q => q.id)
  );
  const keep = (x: Patch) => (!x.q || applied.has(x.q)) && !(x.unless && applied.has(x.unless));

  const nodes: FlowNode[] = sc.finalNodes.filter(keep).map(({ q, unless, ...n }) => {
    const prev = base?.nodes.find(b => b.id === n.id);
    const uiType = prev?.uiType || n.uiType;
    return {
      ...n,
      uiType,
      uiDesc: prev?.uiDesc || n.uiDesc,
      screenshot: prev?.screenshot || wireframe(n.label, uiType, sc.wires[n.id]),
    };
  });
  const edges: FlowEdge[] = sc.finalEdges.filter(keep).map(({ q, unless, ...e }) => e);
  return { title: sc.parsed.title, subtitle: sc.finalSubtitle, nodes, edges };
}

export function recommendedAnswers(sc: DemoScenario): BranchQuestion[] {
  return sc.questions.map(q => {
    const idx = sc.recommended[q.id];
    return idx == null ? { ...q, excluded: true } : { ...q, answer: q.options[idx] };
  });
}
