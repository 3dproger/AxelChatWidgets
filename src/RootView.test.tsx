import { act, render, screen } from "@testing-library/react";
import { Message } from "./ProtocolInterfaces";
import { RootView } from "./RootView";
import i18n from "./i18n";

const mockParams = new URLSearchParams("widget=messages");
const mockSocket = {
    readyState: 1,
    sendMessage: jest.fn(),
    lastMessage: { data: "" },
};

// Jest 27 cannot resolve the router's package exports.
jest.mock("react-router-dom", () => ({ useSearchParams: () => [mockParams] }), { virtual: true });
jest.mock("react-use-websocket", () => ({
    __esModule: true,
    default: () => mockSocket,
    ReadyState: { UNINSTANTIATED: -1, CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 },
}));
jest.mock("./Messages/MessagesListView", () => ({
    MessagesListView: ({ messages }: { messages: Message[] }) => (
        <div>{messages.map(message => message.customAuthorName).join(", ")}</div>
    ),
}));

test("prefers AxelChat, then browser languages in order, then English", async () => {
    const languages = jest.spyOn(navigator, "languages", "get").mockReturnValue(["fi-FI", "ru-RU", "de-DE"]);
    function settings(locale?: string) {
        mockSocket.lastMessage = { data: JSON.stringify({ type: "SETTINGS_UPDATED", data: { settings: { locale } } }) };
    }

    try {
        settings("zh_TW");
        const { rerender } = render(<RootView />);
        expect(i18n.t("edited")).toBe("已編輯");

        settings("uk-UA");
        rerender(<RootView />);
        expect(i18n.t("edited")).toBe("изменено");

        languages.mockReturnValue(["zh-Hant-TW"]);
        settings();
        rerender(<RootView />);
        expect(i18n.t("edited")).toBe("已編輯");

        languages.mockReturnValue(["fi-FI"]);
        settings("cs");
        rerender(<RootView />);
        expect(i18n.t("edited")).toBe("edited");
    } finally {
        languages.mockRestore();
        await act(async () => { await i18n.changeLanguage("en"); });
    }
});

test("translates connection status and widget errors on language changes", async () => {
    mockSocket.lastMessage = { data: JSON.stringify({ type: "SETTINGS_UPDATED", data: { settings: { locale: "ru" } } }) };
    mockSocket.readyState = 0;
    mockParams.set("widget", "sample");
    try {
        const { rerender } = render(<RootView />);
        expect(await screen.findByText("Подключение…")).toBeInTheDocument();
        mockSocket.readyState = 3;
        rerender(<RootView />);
        expect(screen.getByText(/Запустите AxelChat/)).toBeInTheDocument();
        mockSocket.readyState = 1;
        rerender(<RootView />);
        expect(screen.getByText("Ошибка: неизвестный виджет «sample»")).toBeInTheDocument();
        mockSocket.lastMessage = { data: JSON.stringify({ type: "SETTINGS_UPDATED", data: { settings: { locale: "en" } } }) };
        rerender(<RootView />);
        expect(await screen.findByText("Error: Unknown widget 'sample'")).toBeInTheDocument();
    } finally {
        mockSocket.readyState = 1;
        mockParams.set("widget", "messages");
    }
});

test("applies edits to both lists without replaying the last WebSocket event", () => {
    const first = { id: "1", customAuthorName: "Alice" };
    const second = { id: "2", customAuthorName: "Bob" };
    function receive(type: string, messages: Partial<Message>[]) {
        mockSocket.lastMessage = { data: JSON.stringify({ type, data: { messages } }) };
    }

    receive("NEW_MESSAGES_RECEIVED", [first, second]);
    const { rerender } = render(<RootView />);
    rerender(<RootView />);
    expect(screen.getByText("Alice, Bob")).toBeInTheDocument();

    receive("MESSAGES_SELECTED", [second]);
    rerender(<RootView />);
    receive("MESSAGES_CHANGED", [{ ...second, customAuthorName: "Robert" }]);
    rerender(<RootView />);
    expect(screen.getByText("Alice, Robert")).toBeInTheDocument();

    mockParams.set("widget", "selected-messages");
    rerender(<RootView />);
    expect(screen.getByText("Robert")).toBeInTheDocument();
});
