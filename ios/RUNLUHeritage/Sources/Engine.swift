import Foundation
import JavaScriptCore

enum Game: String, Codable, CaseIterable, Identifiable, Sendable {
    case block, herd, gomoku
    var id: String { rawValue }
}

struct Lesson: Decodable, Sendable {
    let title: [String]
    let prompt: [String]
    let feedback: [String]
}

struct BoardDefinition: Decodable, Sendable {
    let points: [[Double]]
    let edges: [[Int]]
    let width: Double
    let height: Double
    let title: [String]
    let rules: [String]
    let lessons: [Lesson]
}

struct Catalog: Decodable, Sendable {
    let games: [String: BoardDefinition]
    let comeback: [[Int]]
    let threeMoveComeback: [[Int]]
    let herdCandidate: [[String]]
    let heritage: [[String]]
    let herdPhilosophy: [[String]]
    let gomokuPhilosophy: [[String]]
    let experimental: [String]
    let reliefSource: [String]
}

struct Position: Decodable, Sendable {
    let board: [Int]
    let actor: Int
    let phase: String
    let chaser: Int
    let result: Int?
    let legal: [[Int]]
    let last: Int?
    let win: [Int]
}

struct LessonAttempt: Decodable, Sendable {
    let correct: Bool
    let hints: [[Int]]
    let snapshot: Position
}

struct Match: Codable, Identifiable, Sendable {
    var id = UUID()
    let game: Game
    var computer = false
    var human = 1
    var level = 2
    var moves: [[Int]] = []
    var rules: String?

    static let threeMoves = "rhg-014-three-moves"
}

enum EngineError: Error { case bundle, response, javascript(String) }

actor Engine {
    private var context: JSContext?

    private struct Request: Encodable {
        let op: String
        var game: Game? = nil
        var moves: [[Int]]? = nil
        var move: [Int]? = nil
        var level: Int? = nil
        var index: Int? = nil
        var rules: String? = nil
    }

    private func call<Value: Decodable>(_ request: Request, as type: Value.Type) throws -> Value {
        let vm: JSContext
        if let existing = context {
            vm = existing
        } else {
            guard let url = Bundle.main.url(forResource: "engine", withExtension: "js"),
                  let instance = JSContext() else { throw EngineError.bundle }
            instance.evaluateScript(try String(contentsOf: url, encoding: .utf8), withSourceURL: url)
            if let failure = instance.exception { throw EngineError.javascript(failure.toString() ?? "") }
            context = instance
            vm = instance
        }
        vm.exception = nil
        let input = String(decoding: try JSONEncoder().encode(request), as: UTF8.self)
        let output = vm.objectForKeyedSubscript("runluHeritage")?.call(withArguments: [input])
        if let failure = vm.exception { throw EngineError.javascript(failure.toString() ?? "") }
        guard let json = output?.toString() else { throw EngineError.response }
        return try JSONDecoder().decode(type, from: Data(json.utf8))
    }

    func catalog() throws -> Catalog { try call(Request(op: "catalog"), as: Catalog.self) }

    func position(_ match: Match) throws -> Position {
        try call(Request(op: "position", game: match.game, moves: match.moves, rules: match.rules), as: Position.self)
    }

    func apply(_ move: [Int], to match: Match) throws -> Position {
        try call(Request(op: "apply", game: match.game, moves: match.moves, move: move, rules: match.rules), as: Position.self)
    }

    func ai(_ match: Match) throws -> [Int]? {
        try call(Request(op: "ai", game: match.game, moves: match.moves, level: match.level, rules: match.rules), as: [Int]?.self)
    }

    func lesson(_ game: Game, index: Int, move: [Int]? = nil) throws -> LessonAttempt {
        try call(Request(op: "lesson", game: game, move: move, index: index), as: LessonAttempt.self)
    }
}
