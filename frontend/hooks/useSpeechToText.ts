import Voice from "@react-native-community/voice";
import { useEffect, useState } from "react";

export default function useSpeechToText(onResult: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);

  useEffect(() => {
    Voice.onSpeechResults = (event: any) => {
      if (event.value?.length > 0) {
        onResult(event.value[0]);
      }
    };

    return () => {
      Voice.destroy().then(Voice.removeAllListeners);
    };
  }, []);

  const startListening = async () => {
    try {
      await Voice.start("en-US");
      setIsListening(true);
    } catch (e) {
      console.error("Voice start error:", e);
    }
  };

  const stopListening = async () => {
    try {
      await Voice.stop();
      setIsListening(false);
    } catch (e) {
      console.error("Voice stop error:", e);
    }
  };

  return { isListening, startListening, stopListening };
}
