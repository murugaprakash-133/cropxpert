import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import { Send } from 'lucide-react-native';
import Markdown from 'react-native-markdown-display';
import { useLocalSearchParams } from 'expo-router';
import { BASE_URL } from '../config';
import { useLanguage } from '@/hooks/useLanguage';
import { buildChatContextPayload, getOrCreateSessionId } from '@/services/agronomyContext';

interface ChatMessage {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
}

interface ChatScreenProps {
  theme?: 'light' | 'dark';
}

const themes = {
  dark: {
    background: '#121212',
    surface: '#1E1E1E',
    primary: '#4CAF50',
    textPrimary: '#FFFFFF',
    textSecondary: '#CCCCCC',
    border: '#333333',
    disabled: '#555555',
  },
  light: {
    background: '#FFFFFF',
    surface: '#F1F1F1',
    primary: '#4CAF50',
    textPrimary: '#000000',
    textSecondary: '#666666',
    border: '#E0E0E0',
    disabled: '#BBBBBB',
  },
};

export default function ChatScreen({ theme = 'dark' }: ChatScreenProps) {
  const colors = themes[theme];
  const flatListRef = useRef<FlatList>(null);
  const sessionIdRef = useRef<string | null>(null);
  const scanIdRef = useRef<string | null>(null);
  const { language } = useLanguage();

  const { disease, solution, sessionId, scanId } = useLocalSearchParams();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      text: "Hello! I'm your CropXpert AI agronomy assistant. Ask me about crop diseases, weather spray windows, fertilizers, or mandi prices.",
      sender: 'bot',
      timestamp: new Date(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    const syncSession = async () => {
      const preferred = typeof sessionId === 'string' ? sessionId : undefined;
      sessionIdRef.current = await getOrCreateSessionId(preferred);
      if (typeof scanId === 'string' && scanId) {
        scanIdRef.current = scanId;
      }
    };
    syncSession();
  }, [sessionId, scanId]);

  useEffect(() => {
    if (disease && solution) {
      const botMessage: ChatMessage = {
        id: Date.now().toString(),
        text: solution.toString(),
        sender: 'bot',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMessage]);
    } else if (disease) {
      handleSendMessage(disease.toString());
    }
  }, [disease, solution]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
    return () => clearTimeout(timeout);
  }, [messages, isTyping]);

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      text: text.trim(),
      sender: 'user',
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);

    try {
      const activeSessionId =
        sessionIdRef.current ||
        (await getOrCreateSessionId(typeof sessionId === 'string' ? sessionId : undefined));
      sessionIdRef.current = activeSessionId;

      const contextPayload = await buildChatContextPayload(language);
      const response = await fetch(`${BASE_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text.trim(),
          session_id: activeSessionId,
          scan_id: scanIdRef.current || undefined,
          ...contextPayload,
        }),
      });

      if (!response.ok) throw new Error('Network error');

      const data = await response.json();

      let reply = data.reply || data.message || data.response || 'Sorry, I could not understand.';
      reply = reply.replace(/^"(.*)"$/, '$1');
      reply = reply.replace(/\\\*/g, '*');

      const botMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: reply,
        sender: 'bot',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          text: '⚠️ Failed to connect to CropXpert backend.',
          sender: 'bot',
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.sender === 'user';
    return (
      <View style={[styles.messageContainer, { alignSelf: isUser ? 'flex-end' : 'flex-start' }]}>
        <View style={[styles.messageBubble, { backgroundColor: isUser ? colors.primary : colors.surface }]}>
          {isUser ? (
            <Text style={{ color: colors.textPrimary, fontSize: 16 }}>{item.text}</Text>
          ) : (
            <Markdown
              style={{
                body: { color: colors.textPrimary, fontSize: 16 },
                strong: { fontWeight: 'bold' },
              }}
            >
              {item.text}
            </Markdown>
          )}
        </View>
        <Text style={{ fontSize: 10, color: colors.textSecondary, marginHorizontal: 4 }}>
          {item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 80}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={[styles.container, { backgroundColor: colors.background }]}>
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
            showsVerticalScrollIndicator={false}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
          />
          {isTyping && (
            <View style={{ marginBottom: 12, alignSelf: 'flex-start' }}>
              <View style={{ backgroundColor: colors.surface, borderRadius: 18, padding: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <ActivityIndicator size="small" color={colors.textSecondary} />
                  <Text style={{ marginLeft: 8, color: colors.textSecondary, fontSize: 14 }}>Typing...</Text>
                </View>
              </View>
            </View>
          )}
          <View
            style={{
              paddingHorizontal: 12,
              paddingTop: 8,
              backgroundColor: colors.surface,
              borderTopWidth: 1,
              borderTopColor: colors.border,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginBottom: Platform.OS === 'ios' ? 5 : 10 }}>
              <TextInput
                style={{
                  flex: 1,
                  borderRadius: 20,
                  backgroundColor: colors.background,
                  paddingHorizontal: 16,
                  paddingVertical: Platform.OS === 'ios' ? 10 : 8,
                  fontSize: 16,
                  maxHeight: 100,
                  color: colors.textPrimary,
                }}
                value={inputText}
                onChangeText={setInputText}
                placeholder="Type a message..."
                placeholderTextColor={colors.textSecondary}
                multiline
                maxLength={500}
                enablesReturnKeyAutomatically
                returnKeyType="send"
                onSubmitEditing={() => handleSendMessage(inputText)}
              />
              <TouchableOpacity
                style={{
                  marginLeft: 8,
                  backgroundColor: inputText.trim() ? colors.primary : colors.disabled,
                  borderRadius: 20,
                  width: 44,
                  height: 44,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
                onPress={() => handleSendMessage(inputText)}
                disabled={!inputText.trim()}
              >
                <Send size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  messageContainer: { marginBottom: 12, maxWidth: '80%' },
  messageBubble: { padding: 12, borderRadius: 18, marginBottom: 4 },
});
