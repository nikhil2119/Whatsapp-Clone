import type { FormEvent } from "react";
import { FileText, Mic, Paperclip, Send, Smile, Trash2, X } from "lucide-react";
import { detectMediaType, formatFileSize } from "../../services/storageService";

type MessageComposerProps = {
  message: string;
  selectedFile: File | null;
  filePreviewUrl: string | null;
  isUploading: boolean;
  uploadProgress: number | null;
  isRecording: boolean;
  recordingSeconds: number;
  isDisabled: boolean;
  onMessageChange: (value: string) => void;
  onSubmit: (e: FormEvent) => Promise<void>;
  onAttachClick: () => void;
  onClearSelectedFile: () => void;
  onStartVoiceRecording: () => void;
  onCancelVoiceRecording: () => void;
  onStopAndSendVoiceRecording: () => void;
};

export function MessageComposer({
  message,
  selectedFile,
  filePreviewUrl,
  isUploading,
  uploadProgress,
  isRecording,
  recordingSeconds,
  isDisabled,
  onMessageChange,
  onSubmit,
  onAttachClick,
  onClearSelectedFile,
  onStartVoiceRecording,
  onCancelVoiceRecording,
  onStopAndSendVoiceRecording,
}: MessageComposerProps) {
  const mins = Math.floor(recordingSeconds / 60);
  const secs = String(recordingSeconds % 60).padStart(2, "0");
  const hasContent = Boolean(message.trim() || selectedFile);
  const mediaType = selectedFile ? detectMediaType(selectedFile.type) : null;

  return (
    <>
      {/* Voice note upload progress */}
      {isUploading && !selectedFile && (
        <div className="z-10 flex items-center gap-3 border-t border-[#e9edef] dark:border-[#303d45] bg-[#f8f9fa] dark:bg-[#1a2730] px-5 py-2.5 max-[640px]:px-2">
          <Mic size={18} className="shrink-0 animate-pulse text-[#00a884]" />
          <div className="min-w-0 flex-1">
            <p className="m-0 text-xs font-medium text-[#111b21] dark:text-[#e9edef]">
              Sending voice note...{" "}
              {uploadProgress !== null ? `${uploadProgress}%` : ""}
            </p>
            {uploadProgress !== null && (
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[#dfe3e5] dark:bg-[#303d45]">
                <div
                  className="h-full bg-[#00a884] transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Selected file preview bar */}
      {selectedFile && (
        <div className="z-10 flex items-center gap-3 border-t border-[#e9edef] dark:border-[#303d45] bg-[#f8f9fa] dark:bg-[#1a2730] px-5 py-2.5 max-[640px]:px-2">
          {mediaType === "image" && filePreviewUrl ? (
            <img
              src={filePreviewUrl}
              alt={selectedFile.name}
              className="h-12 w-12 shrink-0 rounded-md object-cover"
            />
          ) : mediaType === "video" && filePreviewUrl ? (
            <video
              src={filePreviewUrl}
              className="h-12 w-12 shrink-0 rounded-md bg-black object-cover"
            />
          ) : (
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-md bg-[#00a884]/15 text-[#00a884]">
              <FileText size={22} />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="m-0 truncate text-xs font-medium text-[#111b21] dark:text-[#e9edef]">
              {selectedFile.name}
            </p>
            <p className="m-0 text-[11px] text-[#667781] dark:text-[#aebac1]">
              {formatFileSize(selectedFile.size)}
              {isUploading &&
                uploadProgress !== null &&
                ` • Uploading ${uploadProgress}%`}
            </p>
            {isUploading && uploadProgress !== null && (
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[#dfe3e5] dark:bg-[#303d45]">
                <div
                  className="h-full bg-[#00a884] transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            )}
          </div>

          {!isUploading && (
            <button
              type="button"
              onClick={onClearSelectedFile}
              aria-label="Remove attachment"
              className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full text-[#54656f] dark:text-[#aebac1] hover:bg-[#dfe5e7] dark:hover:bg-[#374650]"
            >
              <X size={18} />
            </button>
          )}
        </div>
      )}

      {/* Composer or Voice Recording bar */}
      {isRecording ? (
        <div className="z-10 flex min-h-[70px] shrink-0 items-center gap-3 bg-[#f0f2f5] dark:bg-[#202c33] px-5 py-[10px] max-[900px]:px-[10px] max-[640px]:px-2">
          <button
            type="button"
            onClick={onCancelVoiceRecording}
            aria-label="Cancel voice recording"
            title="Cancel recording"
            className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full text-red-500 transition-colors hover:bg-red-500/10"
          >
            <Trash2 size={20} />
          </button>

          <div className="flex flex-1 items-center gap-2.5 rounded-lg bg-white dark:bg-[#2a3942] px-4 h-[42px]">
            <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-red-500" />
            <span className="text-sm font-medium text-[#111b21] dark:text-[#e9edef]">
              Recording...
            </span>
            <span className="ml-auto font-mono text-xs text-[#667781] dark:text-[#aebac1]">
              {mins}:{secs}
            </span>
          </div>

          <button
            type="button"
            onClick={onStopAndSendVoiceRecording}
            aria-label="Send voice note"
            title="Send voice note"
            className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-[#00a884] text-white transition-colors hover:bg-[#008f72]"
          >
            <Send size={19} />
          </button>
        </div>
      ) : (
        <form
          onSubmit={onSubmit}
          className="z-10 flex min-h-[70px] shrink-0 items-center gap-2 bg-[#f0f2f5] dark:bg-[#202c33] px-5 py-[10px] max-[900px]:gap-[3px] max-[900px]:px-[10px] max-[640px]:gap-1 max-[640px]:px-1 max-[640px]:py-2"
        >
          <button
            type="button"
            className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full text-[#54656f] dark:text-[#aebac1] transition-colors duration-150 hover:bg-[#e4e6e7] dark:hover:bg-[#374650] hover:text-[#202c33] dark:hover:text-white max-[640px]:h-8 max-[640px]:w-8"
            aria-label="Emoji"
          >
            <Smile size={22} />
          </button>

          <button
            type="button"
            onClick={onAttachClick}
            disabled={isDisabled || isUploading}
            className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full text-[#54656f] dark:text-[#aebac1] transition-colors duration-150 hover:bg-[#e4e6e7] dark:hover:bg-[#374650] hover:text-[#202c33] dark:hover:text-white disabled:cursor-not-allowed max-[640px]:h-8 max-[640px]:w-8"
            aria-label="Attach file"
            title="Attach photo, video, or document"
          >
            <Paperclip size={21} />
          </button>

          <input
            value={message}
            onChange={(e) => onMessageChange(e.target.value)}
            placeholder={
              selectedFile ? "Add a caption (optional)" : "Type a message"
            }
            aria-label="Type a message"
            disabled={isDisabled || isUploading}
            maxLength={5000}
            className="h-[42px] min-w-0 flex-1 rounded-lg border-0 bg-white dark:bg-[#2a3942] px-4 text-sm text-[#111b21] dark:text-[#e9edef] outline-none transition-shadow duration-150 placeholder:text-[#8696a0] dark:placeholder:text-[#aebac1] focus:shadow-[0_0_0_1px_#b7c3c9] disabled:cursor-not-allowed max-[640px]:h-[38px] max-[640px]:px-2 max-[640px]:text-xs"
          />

          {hasContent ? (
            <button
              type="submit"
              disabled={isDisabled || isUploading}
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border-0 transition-colors duration-150 max-[640px]:h-8 max-[640px]:w-8 ${
                isDisabled || isUploading
                  ? "cursor-not-allowed bg-transparent text-[#bfc9ce]"
                  : "cursor-pointer bg-[#00a884] text-white hover:bg-[#008f72]"
              }`}
              aria-label="Send message"
            >
              <Send size={19} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartVoiceRecording}
              disabled={isDisabled || isUploading}
              aria-label="Record voice note"
              title="Record voice note"
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border-0 transition-colors duration-150 max-[640px]:h-8 max-[640px]:w-8 ${
                isDisabled || isUploading
                  ? "cursor-not-allowed bg-transparent text-[#bfc9ce]"
                  : "cursor-pointer text-[#54656f] dark:text-[#aebac1] hover:bg-[#e4e6e7] dark:hover:bg-[#374650] hover:text-[#202c33] dark:hover:text-white"
              }`}
            >
              <Mic size={21} />
            </button>
          )}
        </form>
      )}
    </>
  );
}
