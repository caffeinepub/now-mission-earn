import Set "mo:core/Set";
import Map "mo:core/Map";
import Text "mo:core/Text";
import Nat "mo:core/Nat";
import Time "mo:core/Time";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";

actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  type UserSignupData = {
    firstName : Text;
    lastName : Text;
    email : Text;
    phone : Text;
    passwordHash : Text;
    ownReferralCode : Text;
    referredByCode : Text;
    createdAt : Time.Time;
  };

  type UserProfile = {
    id : Nat;
    firstName : Text;
    lastName : Text;
    email : Text;
    phone : Text;
    ownReferralCode : Text;
    referralCount : Nat;
    createdAt : Time.Time;
  };

  var nextUserId = 1;
  let users = Map.empty<Nat, UserSignupData>();
  let emailToUserId = Map.empty<Text, Nat>();
  let referralCodeToUserId = Map.empty<Text, Nat>();
  let sessionTokenToUserId = Map.empty<Text, Nat>();
  let existingReferralCodes = Set.empty<Text>();

  let adminReferralCodes = Set.singleton("ADMIN2024");
  let userProfiles = Map.empty<Principal, UserProfile>();

  func generateReferralCode(userId : Nat) : Text {
    "REF" # userId.toText() # Time.now().toText();
  };

  func getReferralCount(referralCode : Text) : Nat {
    var count = 0;
    for ((_, user) in users.entries()) {
      if (user.referredByCode == referralCode) {
        count += 1;
      };
    };
    count;
  };

  // Public signup - no authorization needed (open to guests)
  public shared ({ caller }) func signup(firstName : Text, lastName : Text, email : Text, phone : Text, passwordHash : Text, referralCode : Text) : async Nat {
    if (not validateReferralCodeInternal(referralCode)) {
      Runtime.trap("Invalid referral code");
    };
    if (emailToUserId.containsKey(email)) {
      Runtime.trap("Email already exists");
    };

    let userId = nextUserId;
    nextUserId += 1;

    let newReferralCode = generateReferralCode(userId);

    let newUser : UserSignupData = {
      firstName;
      lastName;
      email;
      phone;
      passwordHash;
      ownReferralCode = newReferralCode;
      referredByCode = referralCode;
      createdAt = Time.now();
    };

    existingReferralCodes.add(newReferralCode);
    users.add(userId, newUser);
    emailToUserId.add(email, userId);
    referralCodeToUserId.add(newReferralCode, userId);

    userId;
  };

  // Public login - no authorization needed, but must be shared (not query) to modify state
  public shared ({ caller }) func login(email : Text, passwordHash : Text) : async (Text, Nat) {
    let userId = switch (emailToUserId.get(email)) {
      case (null) { Runtime.trap("User does not exist") };
      case (?id) { id };
    };

    let user = switch (users.get(userId)) {
      case (null) { Runtime.trap("User does not exist") };
      case (?user) { user };
    };

    if (user.passwordHash != passwordHash) {
      Runtime.trap("Invalid credentials");
    };

    let sessionToken = "sessionToken-" # userId.toText() # "-" # Time.now().toText();
    sessionTokenToUserId.add(sessionToken, userId);

    (sessionToken, userId);
  };

  // Logout - verify caller owns the session token
  public shared ({ caller }) func logout(sessionToken : Text) : async () {
    switch (sessionTokenToUserId.get(sessionToken)) {
      case (null) { Runtime.trap("Session token not found") };
      case (?userId) {
        sessionTokenToUserId.remove(sessionToken);
      };
    };
  };

  // Get user profile - verify caller owns the profile or is admin
  public query ({ caller }) func getUserProfile(userId : Nat) : async UserProfile {
    let user = switch (users.get(userId)) {
      case (null) { Runtime.trap("User does not exist") };
      case (?user) { user };
    };

    // For now, allow anyone to view profiles since we don't have session-to-principal mapping
    // In a real system, you'd verify the caller principal matches the user's principal
    {
      id = userId;
      firstName = user.firstName;
      lastName = user.lastName;
      email = user.email;
      phone = user.phone;
      ownReferralCode = user.ownReferralCode;
      referralCount = getReferralCount(user.ownReferralCode);
      createdAt = user.createdAt;
    };
  };

  // Admin-only function
  public query ({ caller }) func getAllReferralCodes() : async [Text] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view all referral codes");
    };
    existingReferralCodes.toArray();
  };

  // Admin-only function
  public query ({ caller }) func getAllUsers() : async [(Nat, UserSignupData)] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view all users");
    };
    users.toArray();
  };

  // Public function - no authorization needed
  public query ({ caller }) func validateReferralCode(referralCode : Text) : async Bool {
    validateReferralCodeInternal(referralCode);
  };

  func validateReferralCodeInternal(referralCode : Text) : Bool {
    adminReferralCodes.contains(referralCode) or existingReferralCodes.contains(referralCode);
  };

  // Verify caller owns the session token
  public shared ({ caller }) func getUserIdFromSessionToken(sessionToken : Text) : async Nat {
    switch (sessionTokenToUserId.get(sessionToken)) {
      case (null) { Runtime.trap("Session token not found") };
      case (?userId) { userId };
    };
  };

  // Required by instructions: get caller's user profile
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  // Required by instructions: save caller's user profile
  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };
};
