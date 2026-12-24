import SwiftUI

private let ink = Color(red: 0.13, green: 0.29, blue: 0.23)
private let paper = Color(red: 0.97, green: 0.95, blue: 0.91)

@main
struct HeritageApp: App {
    @StateObject private var store = Store()

    var body: some Scene {
        WindowGroup {
            Home()
                .environmentObject(store)
                .environment(\.locale, Locale(identifier: store.language.localeIdentifier))
                .tint(ink)
                .preferredColorScheme(.light)
        }
    }
}

private enum Route: Hashable {
    case match(Game), library, about, replay(UUID), comeback, threeMoveComeback
}

struct Home: View {
    @EnvironmentObject private var store: Store
    @State private var path: [Route] = []
    @State private var settings = false

    var body: some View {
        NavigationStack(path: $path) {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    if let catalog = store.catalog {
                        HStack {
                            Image("Brand").resizable().scaledToFit().frame(width: 44, height: 44).accessibilityHidden(true)
                            Text(store.text("title")).font(.largeTitle.bold())
                        }
                        VStack(alignment: .leading, spacing: 7) {
                            ForEach(catalog.heritage.indices, id: \.self) { i in
                                Text(store.names(catalog.heritage[i])).font(i == 0 ? .headline : .subheadline)
                            }
                        }
                        .padding(16).frame(maxWidth: .infinity, alignment: .leading)
                        .foregroundStyle(.white).background(ink, in: RoundedRectangle(cornerRadius: 16))
                        ForEach(Game.allCases) { game in
                            if let definition = catalog.games[game.rawValue] {
                                NavigationLink(value: Route.match(game)) {
                                    HStack {
                                        VStack(alignment: .leading) {
                                            Text(store.names(definition.title)).font(.title3.bold())
                                            Text(game == .herd ? store.names(catalog.experimental) :
                                                    store.text("lessons") + " · " + String(definition.lessons.count))
                                                .font(.subheadline).foregroundStyle(.secondary)
                                        }
                                        Spacer()
                                        Image(systemName: "chevron.forward").accessibilityHidden(true)
                                    }
                                    .padding(16).background(.white, in: RoundedRectangle(cornerRadius: 12))
                                }
                                .buttonStyle(.plain)
                                .accessibilityIdentifier("game-\(game.rawValue)")
                            }
                        }
                        NavigationLink(store.text("comeback"), value: Route.comeback)
                        NavigationLink(store.names(catalog.herdCandidate[0]), value: Route.threeMoveComeback)
                        NavigationLink(store.text("library"), value: Route.library)
                        NavigationLink(store.text("about"), value: Route.about)
                    } else {
                        ProgressView(store.text("loading"))
                    }
                }
                .padding()
                .frame(maxWidth: 640)
            }
            .frame(maxWidth: .infinity)
            .background(paper)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button(store.text("settings")) { settings = true }
                }
            }
            .navigationDestination(for: Route.self) { route in
                switch route {
                case .match(let game): MatchScreen(game: game)
                case .library: LibraryScreen()
                case .about: AboutScreen()
                case .replay(let id):
                    if let record = store.archive.records.first(where: { $0.id == id }) {
                        ReplayScreen(record: record, title: store.text("replay"))
                    }
                case .threeMoveComeback:
                    if let catalog = store.catalog {
                        let match = Match(id: UUID(uuidString: "00000000-0000-4000-8000-000000000214")!,
                                          game: .herd, moves: catalog.threeMoveComeback, rules: Match.threeMoves)
                        ReplayScreen(record: Record(match: match, result: nil, date: .distantPast, favorite: false),
                                     title: store.names(catalog.herdCandidate[0]))
                    }
                case .comeback:
                    if let catalog = store.catalog {
                        let match = Match(id: UUID(uuidString: "00000000-0000-4000-8000-000000000099")!, game: .herd, moves: catalog.comeback)
                        ReplayScreen(record: Record(match: match, result: 1, date: .distantPast, favorite: false),
                                     title: store.text("comeback"))
                    }
                }
            }
            .sheet(isPresented: $settings) { SettingsScreen() }
        }
        .task { await store.loadCatalog() }
        .alert(store.notice.map { store.text($0) } ?? "", isPresented: Binding(
            get: { store.notice != nil },
            set: { if !$0 { store.notice = nil } }
        )) {
            Button(store.text("close"), role: .cancel) { store.notice = nil }
        }
    }
}

struct MatchScreen: View {
    let game: Game
    @EnvironmentObject private var store: Store
    private enum Reset {
        case mode(Bool), side(Int), restart
    }

    @State private var pendingReset: Reset?

    var body: some View {
        ScrollView {
            if let catalog = store.catalog,
               let definition = catalog.games[game.rawValue] {
                VStack(alignment: .leading, spacing: 12) {
                    if game != .block {
                        let values = game == .herd ? catalog.herdPhilosophy : catalog.gomokuPhilosophy
                        VStack(alignment: .leading, spacing: 6) {
                            ForEach(values.indices, id: \.self) { i in
                                Text(store.names(values[i])).font(i == 0 ? .headline : .subheadline)
                            }
                        }
                    }
                    if let position = store.presented, store.match?.game == game, store.replay == nil {
                        positionSection(definition, position)
                        DisclosureGroup(store.text("rules")) {
                            Text(store.names(definition.rules)).frame(maxWidth: .infinity, alignment: .leading)
                            if game == .herd {
                                if store.match?.rules == Match.threeMoves {
                                    ForEach(catalog.herdCandidate.indices, id: \.self) { index in
                                        Text(store.names(catalog.herdCandidate[index])).font(.footnote)
                                    }
                                }
                                Text(store.names(catalog.reliefSource)).font(.footnote)
                            }
                        }
                    } else {
                        ProgressView(store.text("loading"))
                    }
                    if game == .herd { Text(store.names(catalog.experimental)).font(.footnote) }
                }
                .padding()
                .frame(maxWidth: 640)
                .navigationTitle(store.names(definition.title))
                .navigationBarTitleDisplayMode(.inline)
            }
        }
        .frame(maxWidth: .infinity)
        .background(paper)
        .onAppear { store.open(game) }
        .onDisappear { store.leave() }
        .alert(store.text("resetTitle"), isPresented: Binding(
            get: { pendingReset != nil },
            set: { if !$0 { pendingReset = nil } }
        ), presenting: pendingReset) { reset in
            Button(store.text("resetConfirm"), role: .destructive) { perform(reset) }
            Button(store.text("cancel"), role: .cancel) {}
        } message: { _ in
            Text(store.text("resetMessage"))
        }
    }

    @ViewBuilder
    private func positionSection(_ definition: BoardDefinition, _ state: Position) -> some View {
        if let index = store.lessonIndex {
            let exercise = definition.lessons[index]
            Text(store.names(exercise.title)).font(.headline)
            Text(store.names(exercise.prompt))
            if store.finishedLesson { Text(store.names(exercise.feedback)).foregroundStyle(ink) }
        } else {
            if let match = store.match { matchControls(match) }
            Text(status(state)).font(.headline)
            if state.chaser != 0 && state.result == nil {
                Text(store.text(state.chaser == 1 ? "chaseBlue" : "chaseRed")).font(.caption)
            }
        }
        GameBoard(game: game, definition: definition, state: state, selected: store.pending?.last ?? store.selected,
                  targets: Set(state.legal.filter { $0.count == 2 && $0.first == store.selected }.compactMap(\.last)),
                  hints: Set(store.hint ? (store.lessonAttempt?.hints.flatMap { $0 } ?? []) : []),
                  coordinateLabels: store.archive.coordinates, text: store.text, action: store.tap)
        if let move = store.pending {
            HStack {
                Button(store.text("confirm")) { store.place(move) }.buttonStyle(.borderedProminent)
                Button(store.text("cancel")) { store.pending = nil; store.selected = nil }
            }
        }
        if let index = store.lessonIndex {
            HStack {
                Button(store.text("hint")) { store.hint = true }.disabled(store.finishedLesson)
                Button(store.text("retry")) { store.startLesson(index) }
                Button(store.text("exitLesson")) { store.exitLesson() }
            }.buttonStyle(.bordered)
            if store.finishedLesson && index + 1 < definition.lessons.count {
                Button(store.text("nextLesson")) { store.startLesson(index + 1) }.buttonStyle(.borderedProminent)
            }
        } else {
            HStack {
                Button(store.text("new")) { requestReset(.restart) }.disabled(store.busy && !store.thinking)
                Button(store.text("undo")) { store.undo() }.disabled(!store.canUndo)
                Button(store.text(isFavorite ? "unfavorite" : "favorite")) { store.favorite() }
                    .disabled(store.match?.moves.isEmpty != false)
            }
            .buttonStyle(.bordered)
            Menu {
                ForEach(definition.lessons.indices, id: \.self) { index in
                    let done = store.archive.completedLessons[game.rawValue]?.contains(index) == true
                    Button {
                        store.startLesson(index)
                    } label: {
                        Label(store.names(definition.lessons[index].title), systemImage: done ? "checkmark.circle.fill" : "circle")
                    }
                }
            } label: {
                Label(store.text("lessons"), systemImage: "graduationcap")
            }
        }
    }

    private var isFavorite: Bool {
        store.archive.records.contains { $0.id == store.match?.id && $0.favorite }
    }

    private func matchControls(_ match: Match) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(store.text("mode")).font(.caption.weight(.semibold))
                .accessibilityHidden(true)
            Picker(store.text("mode"), selection: Binding(
                get: { match.computer },
                set: { if $0 != match.computer { requestReset(.mode($0)) } }
            )) {
                Text(store.text("computer")).tag(true).accessibilityIdentifier("mode-computer")
                Text(store.text("two")).tag(false).accessibilityIdentifier("mode-two")
            }
            if match.computer {
                Text(store.text("level")).font(.caption.weight(.semibold))
                    .accessibilityHidden(true)
                Picker(store.text("level"), selection: Binding(
                    get: { match.level }, set: store.setDifficulty
                )) {
                    Text(store.text("easy")).tag(1).accessibilityIdentifier("difficulty-easy")
                    Text(store.text("normal")).tag(2).accessibilityIdentifier("difficulty-normal")
                    Text(store.text("advanced")).tag(3).accessibilityIdentifier("difficulty-advanced")
                }
                Text(store.text("side")).font(.caption.weight(.semibold))
                    .accessibilityHidden(true)
                Picker(store.text("side"), selection: Binding(
                    get: { match.human },
                    set: { if $0 != match.human { requestReset(.side($0)) } }
                )) {
                    Text(store.text(game == .gomoku ? "black" : "blue")).tag(1).accessibilityIdentifier("side-first")
                    Text(store.text(game == .gomoku ? "white" : "red")).tag(2).accessibilityIdentifier("side-second")
                }
            }
        }
        .pickerStyle(.segmented)
        .disabled(store.busy && !store.thinking)
    }

    private func requestReset(_ reset: Reset) {
        if store.match?.moves.isEmpty == false { pendingReset = reset }
        else { perform(reset) }
    }

    private func perform(_ reset: Reset) {
        switch reset {
        case .mode(let computer): store.restart(computer: computer)
        case .side(let human): store.restart(human: human)
        case .restart: store.restart()
        }
    }

    private func status(_ state: Position) -> String {
        if store.thinking { return store.text("thinking") }
        if let ended = state.result {
            if ended == 0 { return store.text("draw") }
            if game == .gomoku { return store.text(ended == 1 ? "blackWin" : "whiteWin") }
            return store.text(ended == 1 ? "blueWin" : "redWin")
        }
        if state.phase == "unresolved" { return store.text("unresolved") }
        if state.phase == "relief" { return store.text(state.actor == 1 ? "reliefBlue" : "reliefRed") }
        if game == .gomoku { return store.text(state.actor == 1 ? "blackTurn" : "whiteTurn") }
        return store.text(state.actor == 1 ? "blueTurn" : "redTurn")
    }
}

struct LibraryScreen: View {
    @EnvironmentObject private var store: Store
    @State private var favorites = false

    var body: some View {
        let records = store.archive.records
        List {
            Section(store.text("stats")) {
                ForEach(Game.allCases) { game in
                    let results = records.filter { $0.match.game == game }.compactMap(\.result)
                    VStack(alignment: .leading) {
                        Text(store.names(store.catalog?.games[game.rawValue]?.title ?? [game.rawValue,game.rawValue,game.rawValue,game.rawValue]))
                            .font(.headline)
                        stat("games", results.count)
                        stat("winsFirst", results.filter { $0 == 1 }.count)
                        stat("winsSecond", results.filter { $0 == 2 }.count)
                        stat("draws", results.filter { $0 == 0 }.count)
                    }
                }
            }
            Section(store.text("library")) {
                Toggle(store.text("collections"), isOn: $favorites)
                let visible = records.filter { !favorites || $0.favorite }
                if visible.isEmpty { Text(store.text("missing")) }
                ForEach(visible) { record in
                    NavigationLink(value: Route.replay(record.id)) {
                        VStack(alignment: .leading) {
                            if let game = store.catalog?.games[record.match.game.rawValue] {
                                Text(store.names(game.title))
                            }
                            Text(record.date, style: .date).font(.caption)
                        }
                    }
                }
            }
        }
        .navigationTitle(store.text("library"))
    }

    private func stat(_ title: String, _ value: Int) -> some View {
        HStack { Text(store.text(title)); Spacer(); Text(value.formatted()).monospacedDigit() }
            .font(.subheadline)
    }
}

struct ReplayScreen: View {
    let record: Record
    let title: String
    @EnvironmentObject private var store: Store

    var body: some View {
        ScrollView {
            if let state = store.position, let game = store.catalog?.games[record.match.game.rawValue],
               store.replay?.id == record.id {
                VStack(spacing: 16) {
                    GameBoard(game: record.match.game, definition: game, state: state, selected: nil, targets: [],
                              hints: [], coordinateLabels: store.archive.coordinates, text: store.text, action: nil)
                    Text("\(store.replayIndex) / \(record.match.moves.count)").monospacedDigit()
                    HStack {
                        Button(store.text("previous")) { store.changeReplay(-1) }.disabled(store.busy || store.replayIndex == 0)
                        Button(store.text("next")) { store.changeReplay(1) }.disabled(store.busy || store.replayIndex == record.match.moves.count)
                    }.buttonStyle(.bordered)
                }.padding().frame(maxWidth: 640)
            } else {
                ProgressView(store.text("loading"))
            }
        }
        .frame(maxWidth: .infinity)
        .background(paper)
        .navigationTitle(title)
        .onAppear { store.showReplay(record) }
        .onDisappear { store.leave() }
    }
}

struct AboutScreen: View {
    @EnvironmentObject private var store: Store
    var body: some View {
        List {
            Section(store.text("title")) {
                Image("Brand").resizable().scaledToFit().frame(width: 60, height: 60).accessibilityHidden(true)
                Link(store.text("website"), destination: URL(string: "https://runlu.ca/")!)
                Link(store.text("support"), destination: URL(string: "https://runlu.ca/support/heritage/")!)
            }
            Section(store.text("privacy")) {
                Text(store.text("privacyText"))
                Link(store.text("privacy"), destination: URL(string: "https://runlu.ca/privacy/heritage/")!)
            }
        }
        .navigationTitle(store.text("about"))
    }
}

struct SettingsScreen: View {
    @EnvironmentObject private var store: Store
    @Environment(\.dismiss) private var dismiss
    @State private var erase = false

    var body: some View {
        NavigationStack {
            Form {
                // Use an explicit menu button: the automatic Form Picker exposes
                // a non-interactive label on some iOS versions.
                Menu {
                    ForEach(Language.allCases) { language in
                        Button {
                            store.updateSetting(\.language, language)
                        } label: {
                            if store.language == language {
                                Label(language.name, systemImage: "checkmark")
                            } else {
                                Text(language.name)
                            }
                        }
                    }
                } label: {
                    HStack {
                        Text(store.text("language"))
                        Spacer()
                        Text(store.language.name).foregroundStyle(.secondary)
                        Image(systemName: "chevron.up.chevron.down")
                            .font(.caption).foregroundStyle(.secondary)
                            .accessibilityHidden(true)
                    }
                    .contentShape(Rectangle())
                }
                .accessibilityLabel(store.text("language"))
                .accessibilityValue(store.language.name)
                .accessibilityIdentifier("heritage-language-menu")
                Toggle(store.text("sound"), isOn: binding(\.sound))
                Toggle(store.text("haptic"), isOn: binding(\.haptic))
                Toggle(store.text("confirmed"), isOn: binding(\.confirmations))
                Toggle(store.text("coordinates"), isOn: binding(\.coordinates))
                Section(store.text("privacy")) {
                    Text(store.text("privacyText"))
                    Button(store.text("erase"), role: .destructive) { erase = true }
                }
            }
            .navigationTitle(store.text("settings"))
            .toolbar { Button(store.text("close")) { dismiss() } }
            .confirmationDialog(store.text("erase"), isPresented: $erase, titleVisibility: .visible) {
                Button(store.text("erase"), role: .destructive) { store.wipe() }
            } message: { Text(store.text("eraseMessage")) }
        }
    }

    private func binding<T>(_ key: WritableKeyPath<Archive, T>) -> Binding<T> {
        Binding(get: { store.archive[keyPath: key] }, set: { store.updateSetting(key, $0) })
    }
}
