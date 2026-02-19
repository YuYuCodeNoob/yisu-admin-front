import React, { useEffect, useState } from "react";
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
  Space,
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
    // 可选：给一些默认值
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
      <div style={{ padding: 24, maxWidth: 1100, margin: "0 auto" }}>
        <Space
          align="start"
          style={{ width: "100%", justifyContent: "space-between" }}
        >
          <div>
            <Space align="center">
              <Button icon={<ArrowLeftOutlined />} onClick={() => nav(-1)}>
                返回
              </Button>
              <Title level={3} style={{ margin: 0 }}>
                新增酒店
              </Title>
            </Space>
            <div style={{ marginTop: 6 }}>
              <Text type="secondary">
                保存后将自动进入 <b>待审核</b> 状态，无需手动“提交审核”。
              </Text>
            </div>
          </div>

          <Space>
            <Button
              type="primary"
              icon={<SaveOutlined />}
              loading={loading}
              onClick={() => form.submit()}
            >
              保存并提交审核
            </Button>
          </Space>
        </Space>

        <div style={{ height: 16 }} />

        <Card
          style={{
            borderRadius: 16,
            boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
          }}
          bodyStyle={{ padding: 20 }}
        >
          <Form form={form} layout="vertical" onFinish={onSubmit}>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="酒店名称（中文）"
                  name="name"
                  rules={[{ required: true, message: "请输入酒店中文名" }]}
                >
                  <Input placeholder="例如：北京王府半岛酒店" allowClear />
                </Form.Item>
              </Col>

              <Col span={12}>
                <Form.Item label="酒店名称（英文）" name="nameEn">
                  <Input placeholder="The Peninsula Beijing" allowClear />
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
                  />
                </Form.Item>
              </Col>

              <Col span={8}>
                <Form.Item label="星级" name="star">
                  <InputNumber min={0} max={5} style={{ width: "100%" }} />
                </Form.Item>
              </Col>

              <Col span={8}>
                <Form.Item label="最低价（元）" name="minPrice">
                  <InputNumber min={0} precision={2} style={{ width: "100%" }} />
                </Form.Item>
              </Col>

              <Col span={8}>
                <Form.Item label="开业时间" name="openDate">
                  <DatePicker style={{ width: "100%" }} />
                </Form.Item>
              </Col>

              <Col span={8}>
                <Form.Item label="联系电话" name="phone">
                  <Input placeholder="例如：010-85162888" allowClear />
                </Form.Item>
              </Col>

              {/* ✅ 选填：adcode/经纬度 */}
              <Col span={8}>
                <Form.Item
                  label="行政区划 adcode（选填）"
                  name="adcode"
                  tooltip="选填：后续可用于景点/地铁等周边信息匹配"
                >
                  <Input placeholder="例如：110101" allowClear />
                </Form.Item>
              </Col>

              <Col span={4}>
                <Form.Item
                  label="纬度（选填）"
                  name="latitude"
                  tooltip="选填：例如 39.917007"
                >
                  <InputNumber style={{ width: "100%" }} />
                </Form.Item>
              </Col>

              <Col span={4}>
                <Form.Item
                  label="经度（选填）"
                  name="longitude"
                  tooltip="选填：例如 116.410496"
                >
                  <InputNumber style={{ width: "100%" }} />
                </Form.Item>
              </Col>

              <Col span={24}>
                <Form.Item label="酒店简介" name="desc">
                  <TextArea
                    rows={4}
                    placeholder="例如：位于王府井核心商业区的奢华酒店，拥有餐厅、水疗中心和会议设施..."
                    showCount
                    maxLength={300}
                  />
                </Form.Item>
              </Col>
            </Row>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button onClick={() => nav(-1)}>取消</Button>
              <Button type="primary" htmlType="submit" loading={loading}>
                保存并提交审核
              </Button>
            </div>
          </Form>
        </Card>
      </div>
    </>
  );
}
