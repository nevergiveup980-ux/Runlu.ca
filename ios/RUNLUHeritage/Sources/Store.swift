import Foundation
import SwiftUI
import UIKit
import AVFoundation

enum Language: String, Codable, CaseIterable, Identifiable {
    case en, zh, zhHant = "zh-Hant", fr, es
    var id: String { rawValue }
    // Keep the original four-column catalog contract and persisted values intact.
    var number: Int {
        switch self {
        case .en: 0
        case .zh, .zhHant: 1
        case .fr: 2
        case .es: 3
        }
    }
    var localeIdentifier: String { self == .zh ? "zh-Hans" : rawValue }
    func localized(_ values: [String]) -> String {
        guard values.indices.contains(number) else { return values.first ?? "" }
        let text = values[number]
        return self == .zhHant ? traditionalChinese(text) : text
    }
    var name: String {
        switch self {
        case .en: "English"
        case .zh: "简体中文"
        case .zhHant: "繁體中文"
        case .fr: "Français"
        case .es: "Español"
        }
    }

    static var preferred: Language {
        fromPreferredIdentifier(Locale.preferredLanguages.first ?? "en")
    }

    static func fromPreferredIdentifier(_ identifier: String) -> Language {
        let parts = identifier.lowercased().split(whereSeparator: { $0 == "-" || $0 == "_" })
        if parts.first == "zh" {
            if parts.contains("hans") { return .zh }
            if parts.contains("hant") || parts.contains("tw") || parts.contains("hk") || parts.contains("mo") { return .zhHant }
            return .zh
        }
        return Language(rawValue: parts.first.map(String.init) ?? "en") ?? .en
    }
}

struct Record: Codable, Identifiable {
    let match: Match
    let result: Int?
    let date: Date
    var favorite: Bool
    var id: UUID { match.id }
}

struct Archive: Codable {
    var language = Language.preferred
    var sound = false
    var haptic = true
    var confirmations = false
    var coordinates = false
    var current: [String: Match] = [:]
    var records: [Record] = []
    var completedLessons: [String: Set<Int>] = [:]
}

@MainActor
final class Store: ObservableObject {
    @Published var archive = Archive()
    @Published var catalog: Catalog?
    @Published var match: Match?
    @Published var position: Position?
    @Published var lessonIndex: Int?
    @Published var lessonAttempt: LessonAttempt?
    @Published var hint = false
    @Published var selected: Int?
    @Published var pending: [Int]?
    @Published var busy = false
    @Published var thinking = false
    @Published var notice: String?
    @Published var replay: Record?
    @Published var replayIndex = 0

    private let engine = Engine()
    private var task: Task<Void, Never>?
    private var generation = UUID()
    private var audio: AVAudioPlayer?
    private let storage: URL?
    private var storageBlocked = false

    init(storageURL: URL? = nil) {
        storage = storageURL ?? FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)
            .first?.appendingPathComponent("RUNLUHeritage", isDirectory: true)
            .appendingPathComponent("archive.json")
        if let storage, FileManager.default.fileExists(atPath: storage.path) {
            do { archive = try JSONDecoder().decode(Archive.self, from: Data(contentsOf: storage)) }
            catch {
                // Preserve the incompatible file and ask before replacing it.
                storageBlocked = true
                notice = "loadFailed"
            }
        }
    }

    var language: Language { archive.language }
    var presented: Position? { lessonAttempt?.snapshot ?? position }
    var finishedLesson: Bool { lessonAttempt?.correct == true }
    var canUndo: Bool {
        guard let match else { return false }
        let computerOpened = match.computer && match.game == .gomoku && match.human == 2
        return match.moves.count > (computerOpened ? 1 : 0)
    }

    var humanCanMove: Bool {
        guard let match, let position, position.result == nil else { return false }
        return !match.computer || match.human == position.actor
    }

    func names(_ values: [String]) -> String { language.localized(values) }
    func text(_ key: String) -> String { names(nativeCopy[key] ?? [key, key, key, key]) }

    func loadCatalog() async {
        do { catalog = try await engine.catalog() }
        catch { notice = "engineFailed" }
    }

    func save() {
        guard !storageBlocked, let storage else { return }
        do {
            let directory = storage.deletingLastPathComponent()
            try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
            var local = directory
            var settings = URLResourceValues()
            settings.isExcludedFromBackup = true
            try local.setResourceValues(settings)
            try JSONEncoder().encode(archive).write(to: storage, options: [.atomic])
        } catch { notice = "saveFailed" }
    }

    func updateSetting<Value>(_ field: WritableKeyPath<Archive, Value>, _ value: Value) {
        archive[keyPath: field] = value
        save()
    }

    func wipe() {
        cancel()
        guard let storage else { return }
        do {
            if FileManager.default.fileExists(atPath: storage.path) { try FileManager.default.removeItem(at: storage) }
            storageBlocked = false
            archive = Archive()
            match = nil
            position = nil
            lessonIndex = nil
            lessonAttempt = nil
            replay = nil
            notice = nil
        } catch {
            notice = "saveFailed"
        }
    }

    private func cancel() {
        generation = UUID()
        task?.cancel()
        busy = false
        thinking = false
        selected = nil
        pending = nil
    }

    // An obsolete request may finish evaluating locally, but cannot commit.
    private func run(computer: Bool = false, _ operation: @escaping @MainActor (UUID) async throws -> Void) {
        cancel()
        let ticket = generation
        busy = true
        thinking = computer
        task = Task {
            do { try await operation(ticket) }
            catch {
                if generation == ticket {
                    busy = false
                    thinking = false
                    notice = "engineFailed"
                }
            }
        }
    }

    func open(_ game: Game) {
        run { ticket in
            let match = self.archive.current[game.rawValue] ?? Match(game: game, computer: true, rules: game == .herd ? Match.threeMoves : nil)
            let board = try await self.engine.position(match)
            guard self.generation == ticket else { return }
            self.replay = nil
            self.lessonIndex = nil
            self.lessonAttempt = nil
            self.commit(match, board)
        }
    }

    func leave() { cancel() }

    func restart(computer: Bool? = nil, human: Int? = nil) {
        guard let match, !busy || thinking, lessonIndex == nil, replay == nil else { return }
        let fresh = Match(game: match.game, computer: computer ?? match.computer,
                          human: human ?? match.human, level: match.level,
                          rules: match.game == .herd ? Match.threeMoves : nil)
        run { ticket in
            let board = try await self.engine.position(fresh)
            guard self.generation == ticket else { return }
            self.commit(fresh, board)
        }
    }

    func setDifficulty(_ level: Int) {
        guard var updated = match, updated.computer, updated.level != level,
              (1...3).contains(level), !busy || thinking, lessonIndex == nil, replay == nil else { return }
        let shouldReschedule = thinking
        if shouldReschedule { cancel() }
        updated.level = level
        match = updated
        archive.current[updated.game.rawValue] = updated
        save()
        if shouldReschedule { playComputer() }
    }

    func tap(_ index: Int) {
        guard !busy, let match, let board = presented, lessonAttempt != nil || humanCanMove else { return }
        if match.game == .gomoku {
            if board.legal.contains([index]) { offer([index]) }
            return
        }
        if let selected, board.legal.contains([selected, index]) {
            offer([selected, index])
        } else {
            selected = board.legal.contains(where: { $0.first == index }) ? index : nil
            pending = nil
        }
    }

    func offer(_ move: [Int]) {
        if archive.confirmations {
            pending = move
        } else {
            place(move)
        }
    }

    func place(_ move: [Int]) {
        guard let match, !busy else { return }
        if let index = lessonIndex {
            run { ticket in
                let result = try await self.engine.lesson(match.game, index: index, move: move)
                guard self.generation == ticket else { return }
                if result.correct {
                    self.lessonAttempt = result
                    self.archive.completedLessons[match.game.rawValue, default: []].insert(index)
                    self.save()
                    self.feedback()
                } else {
                    self.notice = "wrong"
                }
                self.busy = false
            }
            return
        }
        guard humanCanMove else { return }
        run { ticket in
            let next = try await self.engine.apply(move, to: match)
            guard self.generation == ticket else { return }
            var updated = match
            updated.moves.append(move)
            self.feedback()
            self.commit(updated, next)
        }
    }

    private func commit(_ updated: Match, _ board: Position, schedule: Bool = true) {
        match = updated
        position = board
        archive.current[updated.game.rawValue] = updated
        if let result = board.result {
            upsert(updated, result: result, favorite: archive.records.first(where: { $0.id == updated.id })?.favorite ?? false)
        }
        save()
        busy = false
        thinking = false
        if schedule { playComputer() }
    }

    private func playComputer() {
        guard let match, let position, match.computer, match.human != position.actor,
              position.result == nil, !position.legal.isEmpty, lessonIndex == nil, replay == nil else { return }
        run(computer: true) { ticket in
            try await Task.sleep(for: .milliseconds(90))
            guard let move = try await self.engine.ai(match), self.generation == ticket else {
                if self.generation == ticket { self.busy = false; self.thinking = false }
                return
            }
            let board = try await self.engine.apply(move, to: match)
            guard self.generation == ticket else { return }
            var updated = match
            updated.moves.append(move)
            self.feedback()
            self.commit(updated, board)
        }
    }

    func undo() {
        guard var match, canUndo else { return }
        run { ticket in
            match.moves.removeLast()
            var board = try await self.engine.position(match)
            while !match.moves.isEmpty && match.computer && board.actor != match.human {
                match.moves.removeLast()
                board = try await self.engine.position(match)
            }
            guard self.generation == ticket else { return }
            if let i = self.archive.records.firstIndex(where: { $0.id == match.id }) {
                if self.archive.records[i].favorite { self.upsert(match, result: nil, favorite: true) }
                else { self.archive.records.remove(at: i) }
            }
            self.commit(match, board)
        }
    }

    func startLesson(_ index: Int) {
        guard let match else { return }
        run { ticket in
            let lesson = try await self.engine.lesson(match.game, index: index)
            guard self.generation == ticket else { return }
            self.lessonIndex = index
            self.lessonAttempt = lesson
            self.hint = false
            self.busy = false
        }
    }

    func exitLesson() {
        cancel()
        lessonIndex = nil
        lessonAttempt = nil
        hint = false
        playComputer()
    }

    private func upsert(_ match: Match, result: Int?, favorite: Bool) {
        let date = archive.records.first(where: { $0.id == match.id })?.date ?? Date()
        archive.records.removeAll { $0.id == match.id }
        archive.records.insert(Record(match: match, result: result, date: date, favorite: favorite), at: 0)
    }

    func favorite() {
        guard let match, !match.moves.isEmpty else { return }
        let wasFavorite = archive.records.first(where: { $0.id == match.id })?.favorite ?? false
        if wasFavorite && position?.result == nil { archive.records.removeAll { $0.id == match.id } }
        else { upsert(match, result: position?.result, favorite: !wasFavorite) }
        save()
    }

    func showReplay(_ record: Record, at ply: Int = 0) {
        run { ticket in
            let index = max(0, min(ply, record.match.moves.count))
            var sample = record.match
            sample.moves = Array(sample.moves.prefix(index))
            let state = try await self.engine.position(sample)
            guard self.generation == ticket else { return }
            self.replay = record
            self.replayIndex = index
            self.position = state
            self.lessonIndex = nil
            self.lessonAttempt = nil
            self.busy = false
        }
    }

    func changeReplay(_ step: Int) {
        if let replay { showReplay(replay, at: replayIndex + step) }
    }

    private func feedback() {
        if archive.haptic { UISelectionFeedbackGenerator().selectionChanged() }
        guard archive.sound else { return }
        if audio == nil { audio = try? AVAudioPlayer(data: Self.tone()) }
        audio?.currentTime = 0
        audio?.play()
    }

    private static func tone() -> Data {
        let rate = 22050
        let count = 1600
        var result = Data()
        func word(_ value: Int, bytes: Int) {
            for index in 0..<bytes { result.append(UInt8(truncatingIfNeeded: value >> (8 * index))) }
        }
        result.append(contentsOf: "RIFF".utf8)
        word(36 + 2 * count, bytes: 4)
        result.append(contentsOf: "WAVEfmt ".utf8)
        word(16, bytes: 4); word(1, bytes: 2); word(1, bytes: 2)
        word(rate, bytes: 4); word(rate * 2, bytes: 4); word(2, bytes: 2); word(16, bytes: 2)
        result.append(contentsOf: "data".utf8)
        word(count * 2, bytes: 4)
        for i in 0..<count {
            let t = Double(i) / Double(rate)
            let sample = sin(2 * Double.pi * 510 * t) * exp(-70 * t) * 7500
            word(Int(sample), bytes: 2)
        }
        return result
    }
}
