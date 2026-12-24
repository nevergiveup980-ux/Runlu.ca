import Foundation
import XCTest
@testable import RUNLUHeritage

final class NativeTests: XCTestCase {
    func testBundledRulesAIAndLessons() async throws {
        let engine = Engine()
        let catalog = try await engine.catalog()
        XCTAssertEqual(Game.allCases.compactMap { catalog.games[$0.rawValue]?.lessons.count }, [2, 11, 6])
        for game in Game.allCases {
            let definition = try XCTUnwrap(catalog.games[game.rawValue])
            let match = Match(game: game, computer: true, rules: game == .herd ? Match.threeMoves : nil)
            let opening = try await engine.position(match)
            XCTAssertEqual(definition.points.count, opening.board.count)
            for level in 1...3 {
                var candidate = match
                candidate.level = level
                let response = try await engine.ai(candidate)
                let move = try XCTUnwrap(response)
                XCTAssertTrue(opening.legal.contains(move))
                let next = try await engine.apply(move, to: candidate)
                XCTAssertEqual(next.last, move.last)
            }
            XCTAssertEqual(definition.title.count, 4)
            for index in definition.lessons.indices {
                let lesson = definition.lessons[index]
                XCTAssertEqual(lesson.prompt.count, 4)
                XCTAssertTrue(lesson.title.allSatisfy { !$0.isEmpty })
                let exercise = try await engine.lesson(game, index: index)
                let response = try XCTUnwrap(exercise.hints.first)
                let passed = try await engine.lesson(game, index: index, move: response)
                XCTAssertTrue(passed.correct)
            }
        }
        let relief = try await engine.lesson(.herd, index: 4)
        XCTAssertEqual(relief.snapshot.phase, "relief")
        XCTAssertEqual(relief.snapshot.actor, 2)
        let returned = try await engine.lesson(.herd, index: 6, move: [0, 6])
        XCTAssertTrue(returned.correct)
        XCTAssertEqual(returned.snapshot.board.filter { $0 == 1 }.count, 3)
        XCTAssertEqual(returned.snapshot.chaser, 0)
        XCTAssertNotNil(Bundle.main.url(forResource: "PrivacyInfo", withExtension: "xcprivacy"))
    }

    @MainActor
    func testComebackAndGomokuWins() async throws {
        let engine = Engine()
        let catalog = try await engine.catalog()
        var recorded = Match(game: .herd)
        XCTAssertEqual(catalog.comeback.count, 99)
        for (i, move) in catalog.comeback.enumerated() {
            let next = try await engine.apply(move, to: recorded)
            recorded.moves.append(move)
            if i < 98 { XCTAssertNil(next.result) }
            if i == 49 { XCTAssertEqual(next.board.filter { $0 == 1 }.count, 1) }
            if i == 50 { XCTAssertEqual(next.board.filter { $0 == 1 }.count, 3) }
            if i == 66 { XCTAssertEqual(next.chaser, 1) }
        }
        let won = try await engine.position(recorded)
        XCTAssertEqual(won.result, 1)
        XCTAssertEqual(won.board[28], 2)

        let candidate = Match(game: .herd, moves: catalog.threeMoveComeback, rules: Match.threeMoves)
        let candidateEnd = try await engine.position(candidate)
        let store = Store()
        let candidateRecord = Record(match: candidate, result: candidateEnd.result, date: .distantPast, favorite: false)
        store.showReplay(candidateRecord, at: 14)
        try await settle(store)
        store.changeReplay(1)
        try await settle(store)
        XCTAssertEqual(store.replayIndex, 15)
        XCTAssertEqual(store.position?.board.filter { $0 == 1 }.count, 3)
        let oldArchive = try JSONEncoder().encode(recorded)
        let decoded = try JSONDecoder().decode(Match.self, from: oldArchive)
        XCTAssertNil(decoded.rules)
        let legacyEnd = try await engine.position(decoded)
        XCTAssertEqual(legacyEnd.result, 1)
        XCTAssertTrue([1, 2].contains(candidateEnd.result ?? 0))
        let push = try await engine.lesson(.herd, index: 8, move: [16, 15])
        XCTAssertTrue(push.correct)
        XCTAssertEqual(push.snapshot.board[5], 1)

        let gomoku = Match(game: .gomoku, moves: [[0],[15],[1],[17],[2],[19],[3],[21],[4]])
        let five = try await engine.position(gomoku)
        XCTAssertEqual(five.result, 1)
        XCTAssertEqual(Set(five.win), Set(0...4))
    }

    @MainActor
    func testNativeStorePersistenceFavoritesStatsAndReplay() async throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let storage = directory.appendingPathComponent("archive.json")
        let store = Store(storageURL: storage)
        XCTAssertFalse(store.archive.sound)
        await store.loadCatalog()
        XCTAssertNotNil(store.catalog)
        store.open(.gomoku)
        try await settle(store)
        store.restart(computer: false)
        try await settle(store)
        for locale in Language.allCases {
            store.updateSetting(\.language, locale)
            XCTAssertFalse(store.text("thinking").isEmpty)
            XCTAssertEqual(store.position?.board.count, 225)
        }
        for move in [0,15,1,17,2,19,3,21,4] {
            store.place([move])
            try await settle(store)
        }
        XCTAssertEqual(store.archive.records.compactMap(\.result), [1])
        store.favorite()
        XCTAssertTrue(store.archive.records.first?.favorite == true)
        store.startLesson(0)
        try await settle(store)
        store.place([112])
        try await settle(store)
        XCTAssertEqual(store.archive.completedLessons["gomoku"], Set([0]))
        store.exitLesson()
        XCTAssertEqual(store.position?.result, 1)
        XCTAssertEqual(store.match?.moves.count, 9)

        let restarted = Store(storageURL: storage)
        restarted.open(.gomoku)
        try await settle(restarted)
        XCTAssertEqual(restarted.language, .es)
        XCTAssertEqual(restarted.match?.moves.count, 9)
        XCTAssertEqual(restarted.archive.completedLessons["gomoku"], Set([0]))
        let favorite = try XCTUnwrap(restarted.archive.records.first)
        XCTAssertTrue(favorite.favorite)
        restarted.showReplay(favorite, at: 0)
        try await settle(restarted)
        XCTAssertEqual(restarted.position?.board.filter { $0 != 0 }.count, 0)
        restarted.changeReplay(1)
        try await settle(restarted)
        XCTAssertEqual(restarted.position?.last, 0)
        restarted.showReplay(favorite, at: 9)
        try await settle(restarted)
        XCTAssertEqual(restarted.position?.result, 1)
        restarted.wipe()
        XCTAssertFalse(FileManager.default.fileExists(atPath: storage.path))
    }

    @MainActor
    func testMatchDefaultsIndependentPreferencesAndDifficultyChange() async throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let archive = directory.appendingPathComponent("archive.json")
        let store = Store(storageURL: archive)
        for game in Game.allCases {
            store.open(game)
            try await settle(store)
            XCTAssertEqual(store.match?.computer, true)
            XCTAssertEqual(store.match?.level, 2)
            XCTAssertEqual(store.match?.human, 1)
        }
        store.setDifficulty(3)
        XCTAssertEqual(store.match?.level, 3)
        store.restart(human: 2)
        let deadline = ContinuousClock.now + .seconds(5)
        while !store.thinking && ContinuousClock.now < deadline {
            try await Task.sleep(for: .milliseconds(5))
        }
        XCTAssertTrue(store.thinking)
        let matchID = store.match?.id
        let beforeAI = store.position?.board
        store.setDifficulty(1)
        store.setDifficulty(2)
        XCTAssertEqual(store.match?.id, matchID)
        XCTAssertEqual(store.position?.board, beforeAI)
        try await settle(store)
        XCTAssertEqual(store.match?.moves.count, 1)
        XCTAssertEqual(store.match?.moves.first, [112])
        let moves = store.match?.moves
        let board = store.position?.board
        store.setDifficulty(3)
        XCTAssertEqual(store.match?.id, matchID)
        XCTAssertEqual(store.match?.moves, moves)
        XCTAssertEqual(store.position?.board, board)

        store.open(.block)
        try await settle(store)
        store.setDifficulty(1)
        store.restart(computer: false)
        try await settle(store)
        store.restart()
        try await settle(store)
        XCTAssertEqual(store.match?.computer, false)
        XCTAssertEqual(store.match?.level, 1)

        let restored = Store(storageURL: archive)
        restored.open(.gomoku)
        try await settle(restored)
        XCTAssertEqual(restored.match?.id, matchID)
        XCTAssertEqual(restored.match?.moves, moves)
        XCTAssertEqual(restored.match?.computer, true)
        XCTAssertEqual(restored.match?.level, 3)
        XCTAssertEqual(restored.match?.human, 2)
        restored.open(.block)
        try await settle(restored)
        XCTAssertEqual(restored.match?.computer, false)
        XCTAssertEqual(restored.match?.level, 1)
        restored.open(.herd)
        try await settle(restored)
        XCTAssertEqual(restored.match?.computer, true)
        XCTAssertEqual(restored.match?.level, 2)
    }

    @MainActor
    func testFiveLanguagesAndLegacyArchiveCompatibility() async throws {
        XCTAssertEqual(Language.allCases, [.en, .zh, .zhHant, .fr, .es])
        XCTAssertEqual(Language.fromPreferredIdentifier("zh-Hant-HK"), .zhHant)
        XCTAssertEqual(Language.fromPreferredIdentifier("zh-TW"), .zhHant)
        XCTAssertEqual(Language.fromPreferredIdentifier("zh-Hans-CN"), .zh)
        XCTAssertEqual(Language.fromPreferredIdentifier("zh-Hans-TW"), .zh)
        XCTAssertEqual(Language.fromPreferredIdentifier("fr-CA"), .fr)
        XCTAssertEqual(Language.fromPreferredIdentifier("es-MX"), .es)
        XCTAssertEqual(Language.fromPreferredIdentifier("en-CA"), .en)
        XCTAssertEqual(Language.fromPreferredIdentifier("de-DE"), .en)
        XCTAssertEqual(Language.zhHant.localized(nativeCopy["title"]!), "潤廬傳統棋苑")
        XCTAssertEqual(Language.zhHant.localized(nativeCopy["settings"]!), "設定")
        XCTAssertEqual(Language.zhHant.localized(nativeCopy["board"]!), "棋盤")
        XCTAssertEqual(Language.zhHant.localized(nativeCopy["haptic"]!), "觸覺回饋")
        XCTAssertEqual(Language.zhHant.localized(nativeCopy["chaseBlue"]!), "藍方趕牛")
        XCTAssertEqual(Language.zhHant.localized(nativeCopy["language"]!), "語言")
        let engine = Engine()
        let catalog = try await engine.catalog()
        var strings = Array(nativeCopy.values)
        for definition in catalog.games.values {
            strings += [definition.title, definition.rules]
            for lesson in definition.lessons { strings += [lesson.title, lesson.prompt, lesson.feedback] }
        }
        strings += catalog.heritage + catalog.herdPhilosophy + catalog.gomokuPhilosophy + catalog.herdCandidate
        strings += [catalog.experimental, catalog.reliefSource]
        for values in strings {
            XCTAssertEqual(values.count, 4)
            for (language, index) in [(Language.en, 0), (.zh, 1), (.fr, 2), (.es, 3)] {
                XCTAssertEqual(language.localized(values), values[index])
            }
            XCTAssertFalse(Language.zhHant.localized(values).isEmpty)
        }
        XCTAssertEqual(Language.zhHant.localized(catalog.games["herd"]!.title), traditionalChinese(catalog.games["herd"]!.title[1]))
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: dir) }
        let storage = dir.appendingPathComponent("archive.json")
        let store = Store(storageURL: storage)
        store.updateSetting(\.language, .zh)
        store.open(.herd)
        try await settle(store)
        let oldMatch = try XCTUnwrap(store.match)
        let oldArchive = try Data(contentsOf: storage)
        XCTAssertEqual(try JSONDecoder().decode(Archive.self, from: oldArchive).language, .zh)
        store.updateSetting(\.language, .zhHant)
        let reopened = Store(storageURL: storage)
        XCTAssertEqual(reopened.language, .zhHant)
        reopened.open(.herd)
        try await settle(reopened)
        XCTAssertEqual(reopened.match?.id, oldMatch.id)
        XCTAssertEqual(reopened.match?.moves, oldMatch.moves)
        XCTAssertEqual(reopened.match?.rules, oldMatch.rules)
        XCTAssertNotNil(Bundle.main.path(forResource: "InfoPlist", ofType: "strings", inDirectory: nil, forLocalization: "zh-Hant"))
    }

    @MainActor
    private func settle(_ store: Store) async throws {
        let end = ContinuousClock.now + .seconds(10)
        while store.busy && ContinuousClock.now < end {
            try await Task.sleep(for: .milliseconds(20))
        }
        XCTAssertFalse(store.busy, "Native request did not finish")
        XCTAssertNil(store.notice)
    }
}
