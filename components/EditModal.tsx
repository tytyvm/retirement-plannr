"use client";

import { useState, useEffect, useRef } from "react";
import { X, DollarSign, Percent, Hash } from "lucide-react";
import { cn } from "@/lib/utils";

interface EditModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  value: number;
  onChange: (value: number) => void;
  type: "currency" | "percent" | "number";
  min?: number;
  max?: number;
  step?: number;
}

export function EditModal({
  isOpen,
  onClose,
  title,
  description,
  value,
  onChange,
  type,
  min = 0,
  max,
  step = 1,
}: EditModalProps) {
  const [inputValue, setInputValue] = useState(value.toString());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setInputValue(value.toString());
      setTimeout(() => inputRef.current?.select(), 100);
    }
  }, [isOpen, value]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numValue = parseFloat(inputValue);
    if (!isNaN(numValue)) {
      onChange(numValue);
    }
    onClose();
  };

  const handleQuickAdjust = (amount: number) => {
    const current = parseFloat(inputValue) || 0;
    const newValue = Math.max(min, current + amount);
    if (max !== undefined) {
      setInputValue(Math.min(max, newValue).toString());
    } else {
      setInputValue(newValue.toString());
    }
  };

  if (!isOpen) return null;

  const Icon = type === "currency" ? DollarSign : type === "percent" ? Percent : Hash;
  
  const quickAdjustValues = type === "currency" 
    ? [-1000, -100, 100, 1000]
    : type === "percent"
    ? [-1, -0.5, 0.5, 1]
    : [-5, -1, 1, 5];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative w-full max-w-md mx-4 animate-fade-in">
        <div className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
            <div>
              <h2 className="text-lg font-semibold text-white">{title}</h2>
              {description && (
                <p className="text-sm text-slate-400 mt-0.5">{description}</p>
              )}
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Input */}
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-slate-700">
                <Icon className="w-5 h-5 text-emerald-400" />
              </div>
              <input
                ref={inputRef}
                type="number"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                min={min}
                max={max}
                step={step}
                className="w-full pl-16 pr-4 py-4 bg-slate-900/50 border border-slate-600 rounded-xl text-2xl font-bold text-white text-right focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all tabular-nums"
              />
            </div>

            {/* Quick adjust buttons */}
            <div className="flex gap-2">
              {quickAdjustValues.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => handleQuickAdjust(amount)}
                  className={cn(
                    "flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors",
                    amount < 0
                      ? "bg-rose-500/10 text-rose-400 hover:bg-rose-500/20"
                      : "bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                  )}
                >
                  {amount > 0 ? "+" : ""}
                  {type === "currency" && amount !== 0 ? "$" : ""}
                  {amount}
                  {type === "percent" ? "%" : ""}
                </button>
              ))}
            </div>

            {/* Slider for visual feedback */}
            {max && (
              <div className="space-y-2">
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={parseFloat(inputValue) || min}
                  onChange={(e) => setInputValue(e.target.value)}
                  className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
                <div className="flex justify-between text-xs text-slate-500">
                  <span>{type === "currency" ? "$" : ""}{min}{type === "percent" ? "%" : ""}</span>
                  <span>{type === "currency" ? "$" : ""}{max}{type === "percent" ? "%" : ""}</span>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 px-4 rounded-xl text-slate-300 bg-slate-700 hover:bg-slate-600 font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-3 px-4 rounded-xl text-white bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 font-medium transition-all shadow-lg shadow-emerald-500/25"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

