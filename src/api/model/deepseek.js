// DeepSeek 后端接口 - 流式对话
// onChunk: 收到正式回答内容(content)时回调
// onReasoning: 收到推理模型的思考过程(reasoning_content)时回调
export const chatStream = async (prompt, onChunk, onReasoning) => {
  try {
    const formData = new URLSearchParams()
    formData.append('prompt', prompt)

    const response = await fetch('/api/deepseek/chatStream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
      },
      body: formData
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    // 解析一行 SSE 数据，例如 data:{...}
    const parseLine = (line) => {
      const trimmed = line.trim()
      if (!trimmed || !trimmed.startsWith('data:')) return

      const dataStr = trimmed.slice(5).trim()
      if (!dataStr || dataStr === '[DONE]') return

      try {
        const data = JSON.parse(dataStr)
        if (!data.choices || data.choices.length === 0) return

        const delta = data.choices[0].delta
        if (!delta) return

        // 正式回答内容
        if (delta.content) {
          onChunk && onChunk(delta.content)
        }
        // 推理模型的思考过程（deepseek-v4-pro 等会先输出该字段）
        if (delta.reasoning_content) {
          onReasoning && onReasoning(delta.reasoning_content)
        }
      } catch (e) {
        // 忽略解析错误
      }
    }

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      // 最后一段可能是不完整的行，留到下一批处理
      buffer = lines.pop() || ''

      for (const line of lines) {
        parseLine(line)
      }
    }

    // 处理流结束后缓冲区中剩余的最后一行
    if (buffer.trim()) {
      parseLine(buffer)
    }
  } catch (error) {
    console.error('AI对话请求失败:', error)
    throw error
  }
}
