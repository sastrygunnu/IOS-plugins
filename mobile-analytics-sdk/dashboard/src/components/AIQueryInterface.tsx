'use client';

import { useState } from 'react';
import axios from 'axios';
import { Send, Sparkles } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export default function AIQueryInterface() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([
    "How many users do I have today?",
    "What are my top 5 most used features?",
    "Where are most of my users located?",
    "Show me the crash rate for the last week",
    "What's the average app start time?"
  ]);

  const askQuestion = async (q: string) => {
    if (!q.trim()) return;

    setLoading(true);
    setQuestion(q);

    try {
      const response = await axios.post(`${API_URL}/api/query/ask`, {
        question: q
      });
      setAnswer(response.data);
    } catch (error) {
      console.error('Failed to ask question:', error);
      setAnswer({
        answer: 'Sorry, I encountered an error processing your question. Please try again.',
        error: true
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gradient-to-r from-purple-500 to-blue-500 rounded-lg shadow-lg p-6 text-white">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-6 h-6" />
        <h2 className="text-xl font-bold">Ask AI About Your Data</h2>
      </div>

      <p className="text-white/90 mb-4">
        Ask questions about your analytics data in natural language
      </p>

      {/* Input */}
      <div className="flex gap-2 mb-4">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && askQuestion(question)}
          placeholder="Ask anything about your data..."
          className="flex-1 px-4 py-3 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-white/50"
        />
        <button
          onClick={() => askQuestion(question)}
          disabled={loading || !question.trim()}
          className="px-6 py-3 bg-white text-purple-600 rounded-lg font-semibold hover:bg-white/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {loading ? (
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-purple-600"></div>
          ) : (
            <>
              <Send className="w-5 h-5" />
              Ask
            </>
          )}
        </button>
      </div>

      {/* Suggestions */}
      {!answer && (
        <div className="space-y-2">
          <p className="text-sm text-white/70">Try asking:</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((suggestion, i) => (
              <button
                key={i}
                onClick={() => askQuestion(suggestion)}
                className="px-3 py-1 bg-white/20 rounded-full text-sm hover:bg-white/30 transition"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Answer */}
      {answer && (
        <div className="mt-4 bg-white/10 backdrop-blur-sm rounded-lg p-4">
          <p className="text-white font-medium mb-2">Answer:</p>
          <p className="text-white/90">{answer.answer}</p>

          {answer.data && answer.data.insights && (
            <div className="mt-3 pt-3 border-t border-white/20">
              <p className="text-sm text-white/70 mb-2">Key Insights:</p>
              <ul className="space-y-1">
                {answer.data.insights.map((insight: string, i: number) => (
                  <li key={i} className="text-sm text-white/90">
                    • {insight}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button
            onClick={() => {
              setAnswer(null);
              setQuestion('');
            }}
            className="mt-3 text-sm text-white/70 hover:text-white"
          >
            Ask another question →
          </button>
        </div>
      )}
    </div>
  );
}
