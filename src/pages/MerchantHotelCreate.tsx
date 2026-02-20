import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Row,
  Typography,
  message,
} from "antd";
import { ArrowLeftOutlined, SaveOutlined } from "@ant-design/icons";

import { createMerchantHotel, type CreateHotelReq } from "../api/merchant";

const { Title, Text } = Typography;
const { TextArea } = Input;

export default function MerchantHotelCreate() {
  const nav = useNavigate();
  const [msg, ctx] = message.useMessage();
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm<CreateHotelReq>();

  useEffect(() => {
    form.setFieldsValue({
      star: 5,
    });
  }, [form]);

  async function onSubmit(values: any) {
    const payload: CreateHotelReq = {
      ...values,
      openDate: values.openDate ? values.openDate.format("YYYY-MM-DD") : undefined,
    };

    setLoading(true);
    try {
      const resp = await createMerchantHotel(payload);
      if (!resp?.ok) {
        msg.error(resp?.error ?? "新增失败");
        return;
      }

      msg.success(resp.message ?? "已保存并提交审核");
      nav("/merchant", { replace: true });
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "请求失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {ctx}
      <div style={{ padding: 24, maxWidth: 1200, margin: "0 auto" }}>
        <div
          style={{
            width: "100%",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => nav(-1)}
              size="large"
              style={{ borderRadius: 10 }}
            >
              返回
            </Button>
            <div>
              <Title level={3} style={{ margin: 0, color: "#1a1a1a" }}>
                新增酒店
              </Title>
              <Text type="secondary" style={{ fontSize: 14 }}>
                保存后将自动进入 <Text strong>待审核</Text> 状态
              </Text>
            </div>
          </div>

          <Button
            type="primary"
            icon={<SaveOutlined />}
            loading={loading}
            onClick={() => form.submit()}
            size="large"
            style={{
              borderRadius: 10,
              background: "linear-gradient(135deg, #1677ff 0%, #4096ff 100%)",
              boxShadow: "0 4px 16px rgba(22, 119, 255, 0.35)",
            }}
          >
            保存并提交审核
          </Button>
        </div>

        <div style={{ height: 24 }} />

        <Card
          style={{
            borderRadius: 20,
            boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
            border: "none",
          }}
        >
          <Form form={form} layout="vertical" onFinish={onSubmit}>
            <Row gutter={[20, 0]}>
              <Col xs={24} lg={12}>
                <Form.Item
                  label="酒店名称（中文）"
                  name="name"
                  rules={[{ required: true, message: "请输入酒店中文名" }]}
                >
                  <Input
                    placeholder="例如：北京王府半岛酒店"
                    allowClear
                    size="large"
                    style={{ borderRadius: 10 }}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} lg={12}>
                <Form.Item label="酒店名称（英文）" name="nameEn">
                  <Input
                    placeholder="The Peninsula Beijing"
                    allowClear
                    size="large"
                    style={{ borderRadius: 10 }}
                  />
                </Form.Item>
              </Col>

              <Col span={24}>
                <Form.Item
                  label="酒店地址"
                  name="address"
                  rules={[{ required: true, message: "请输入酒店详细地址" }]}
                >
                  <Input
                    placeholder="例如：北京市东城区王府井金鱼胡同8号"
                    allowClear
                    size="large"
                    style={{ borderRadius: 10 }}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} sm={8}>
                <Form.Item label="星级" name="star">
                  <InputNumber
                    min={0}
                    max={5}
                    style={{ width: "100%", borderRadius: 10, height: 40 }}
                    placeholder="0-5"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} sm={8}>
                <Form.Item label="最低价（元）" name="minPrice">
                  <InputNumber
                    min={0}
                    precision={2}
                    style={{ width: "100%", borderRadius: 10, height: 40 }}
                    placeholder="0.00"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} sm={8}>
                <Form.Item label="开业时间" name="openDate">
                  <DatePicker style={{ width: "100%", borderRadius: 10, height: 40 }} />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12}>
                <Form.Item label="联系电话" name="phone">
                  <Input
                    placeholder="例如：010-85162888"
                    allowClear
                    size="large"
                    style={{ borderRadius: 10 }}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12}>
                <Form.Item
                  label="行政区划 adcode（选填）"
                  name="adcode"
                  tooltip="选填：后续可用于景点/地铁等周边信息匹配"
                >
                  <Input
                    placeholder="例如：110101"
                    allowClear
                    size="large"
                    style={{ borderRadius: 10 }}
                  />
                </Form.Item>
              </Col>

              <Col xs={12} sm={6}>
                <Form.Item
                  label="纬度（选填）"
                  name="latitude"
                  tooltip="选填：例如 39.917007"
                >
                  <InputNumber style={{ width: "100%", borderRadius: 10, height: 40 }} />
                </Form.Item>
              </Col>

              <Col xs={12} sm={6}>
                <Form.Item
                  label="经度（选填）"
                  name="longitude"
                  tooltip="选填：例如 116.410496"
                >
                  <InputNumber style={{ width: "100%", borderRadius: 10, height: 40 }} />
                </Form.Item>
              </Col>

              <Col span={24}>
                <Form.Item label="酒店简介" name="desc">
                  <TextArea
                    rows={5}
                    placeholder="例如：位于王府井核心商业区的奢华酒店，拥有餐厅、水疗中心和会议设施..."
                    showCount
                    maxLength={300}
                    style={{ borderRadius: 10 }}
                  />
                </Form.Item>
              </Col>
            </Row>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 24, paddingTop: 24, borderTop: "1px solid #f0f0f0" }}>
              <Button onClick={() => nav(-1)} size="large" style={{ borderRadius: 10 }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit" loading={loading} size="large" style={{ borderRadius: 10 }}>
                保存并提交审核
              </Button>
            </div>
          </Form>
        </Card>
      </div>
    </>
  );
}
